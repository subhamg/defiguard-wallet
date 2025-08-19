import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Web3 from "web3";
import { weiGt, weiSub } from "../utils/wei";

// Constants & Utilities
const POLL_INTERVAL_MS = 10000;
const INCOMING_CLEAR_MS = 8000;

const CHAIN_LABELS = {
  1: "Ethereum Mainnet",
  11155111: "Sepolia",
  5: "Goerli",
  137: "Polygon",
  80002: "Polygon Amoy",
  42161: "Arbitrum One",
  10: "Optimism",
  8453: "Base",
  31337: "Local (Hardhat)",
};

/** Shortens 0x addresses like 0x1234…abcd */
function shortenAddress(address) {
  if (!address) return "";
  return address.slice(0, 6) + "…" + address.slice(-4);
}

/**
 * Maps a chainId (number) to a human-readable label.
 * Falls back to "Chain <id>" if unknown.
 */
function networkLabelFromChainId(cid) {
  const id = Number(cid);
  if (!id && id !== 0) return "";
  return CHAIN_LABELS[id] || `Chain ${id}`;
}

export default function useWeb3Wallet() {
  const [web3, setWeb3] = useState(null);
  const [providerType, setProviderType] = useState(null); // 'metamask' | null
  const [address, setAddress] = useState("");
  const [chainId, setChainId] = useState(null);
  const [balanceEth, setBalanceEth] = useState("0");
  const [isConnecting, setIsConnecting] = useState(false);
  const [lastIncomingIncreaseEth, setLastIncomingIncreaseEth] = useState(null);

  // Refs for lifecycle & concurrency
  const isMountedRef = useRef(false);
  const balanceWeiRef = useRef("0");
  const blockSubRef = useRef(null);
  const pollIntervalRef = useRef(null);
  const incomingClearTimeoutRef = useRef(null);
  const refreshInFlightRef = useRef(false);
  const refreshPendingRef = useRef(false);

  // Init provider on mount
  useEffect(() => {
    isMountedRef.current = true;

    (async () => {
      try {
        if (typeof window !== "undefined" && window.ethereum) {
          const w3 = new Web3(window.ethereum);
          setWeb3(w3);
          setProviderType("metamask");

          // Preload chainId
          try {
            const cid = await w3.eth.getChainId();
            if (isMountedRef.current) setChainId(cid);
          } catch (_) {
            /* noop */
          }
        }
      } catch (_) {
        // noop: UI can show an error when user attempts an action
      }
    })();

    return () => {
      isMountedRef.current = false;
      // Clear any timeouts/intervals/subscriptions
      if (incomingClearTimeoutRef.current) {
        clearTimeout(incomingClearTimeoutRef.current);
        incomingClearTimeoutRef.current = null;
      }
      if (blockSubRef.current?.unsubscribe) {
        try {
          blockSubRef.current.unsubscribe();
        } catch (_) {}
        blockSubRef.current = null;
      }
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, []);

  // Subscribe to new blocks or poll for balance
  useEffect(() => {
    if (!web3 || !address) return;

    // Clear existing watchers before creating new ones
    if (blockSubRef.current?.unsubscribe) {
      try {
        blockSubRef.current.unsubscribe();
      } catch (_) {}
      blockSubRef.current = null;
    }
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    const startPolling = () => {
      if (pollIntervalRef.current) return;
      pollIntervalRef.current = setInterval(refreshBalance, POLL_INTERVAL_MS);
    };

    // Try subscription first (works with WS providers; MetaMask usually doesn’t support eth_subscribe)
    try {
      const sub = web3.eth.subscribe && web3.eth.subscribe("newBlockHeaders");
      if (sub?.on) {
        blockSubRef.current = sub
          .on("data", () => refreshBalance())
          .on("error", () => startPolling());
      } else {
        startPolling();
      }
    } catch (_) {
      startPolling();
    }

    return () => {
      if (blockSubRef.current?.unsubscribe) {
        try {
          blockSubRef.current.unsubscribe();
        } catch (_) {}
        blockSubRef.current = null;
      }
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [web3, address]);

  // React to MetaMask events
  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) return;
    const eth = window.ethereum;

    const onAccountsChanged = (accounts) => {
      const next = accounts?.length ? accounts[0] : "";
      setAddress(next);
      refreshBalance();
    };

    const onChainChanged = async () => {
      if (web3) {
        try {
          const cid = await web3.eth.getChainId();
          setChainId(cid);
        } catch (_) {
          /* noop */
        }
      }
      refreshBalance();
    };

    eth.on?.("accountsChanged", onAccountsChanged);
    eth.on?.("chainChanged", onChainChanged);

    return () => {
      eth.removeListener?.("accountsChanged", onAccountsChanged);
      eth.removeListener?.("chainChanged", onChainChanged);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [web3]);

  // Balance refresh (debounced)
  const refreshBalance = useCallback(async () => {
    if (!web3 || !address) return null;

    // prevent overlapping RPC calls
    if (refreshInFlightRef.current) {
      refreshPendingRef.current = true;
      return null;
    }
    refreshInFlightRef.current = true;

    try {
      const balanceWei = await web3.eth.getBalance(address);
      if (!isMountedRef.current) return null;

      const prevWei = balanceWeiRef.current;
      const nextEth = web3.utils.fromWei(balanceWei, "ether");
      setBalanceEth(nextEth);

      // Detect incoming ETH (balance increased)
      if (prevWei && weiGt(balanceWei, prevWei)) {
        const diffWei = weiSub(balanceWei, prevWei);
        const diffEth = Number(web3.utils.fromWei(String(diffWei), "ether"));
        setLastIncomingIncreaseEth(diffEth);

        if (incomingClearTimeoutRef.current) {
          clearTimeout(incomingClearTimeoutRef.current);
        }
        incomingClearTimeoutRef.current = setTimeout(() => {
          if (!isMountedRef.current) return;
          setLastIncomingIncreaseEth(null);
          incomingClearTimeoutRef.current = null;
        }, INCOMING_CLEAR_MS);
      }

      balanceWeiRef.current = balanceWei;
      return nextEth;
    } catch (_) {
      return null;
    } finally {
      refreshInFlightRef.current = false;
      if (refreshPendingRef.current) {
        refreshPendingRef.current = false;
        // small delay to avoid hot loops
        setTimeout(() => {
          if (isMountedRef.current) refreshBalance();
        }, 200);
      }
    }
  }, [web3, address]);

  // Connect (MetaMask)
  const connect = useCallback(async () => {
    if (!web3 || providerType !== "metamask" || !window.ethereum) {
      throw new Error("MetaMask not available. Please install MetaMask.");
    }

    setIsConnecting(true);
    try {
      // Ask for permissions where supported (ok to ignore failures)
      try {
        await window.ethereum.request({
          method: "wallet_requestPermissions",
          params: [{ eth_accounts: {} }],
        });
      } catch (_) {}

      await window.ethereum.request({ method: "eth_requestAccounts" });
      const accounts = await web3.eth.getAccounts();
      const selected = accounts?.length ? accounts[0] : "";

      setAddress(selected);

      try {
        const cid = await web3.eth.getChainId();
        setChainId(cid);
      } catch (_) {}

      await refreshBalance();
      return selected;
    } finally {
      setIsConnecting(false);
    }
  }, [web3, providerType, refreshBalance]);

  // Send ETH
  const sendEth = useCallback(
    async (to, amountEth) => {
      if (!web3) throw new Error("Web3 not initialized");
      if (providerType !== "metamask")
        throw new Error("Sending disabled without MetaMask");
      if (!address) throw new Error("Connect wallet first");

      // Validate inputs
      if (!web3.utils.isAddress(to))
        throw new Error("Invalid recipient address");
      const amountNum = Number(amountEth);
      if (!amountEth || Number.isNaN(amountNum) || amountNum <= 0) {
        throw new Error("Amount must be a positive number");
      }

      const value = web3.utils.toWei(String(amountEth), "ether");

      try {
        const tx = await web3.eth.sendTransaction({ from: address, to, value });
        await refreshBalance();
        return (tx && (tx.transactionHash || tx.hash)) || "";
      } catch (err) {
        const message = (err && err.message) || String(err);
        throw new Error(message);
      }
    },
    [web3, address, providerType, refreshBalance]
  );

  // Disconnect (local only)
  const disconnect = useCallback(() => {
    // Local state reset; MetaMask disconnect is controlled in-wallet.
    setAddress("");
    setBalanceEth("0");
    setLastIncomingIncreaseEth(null);
    balanceWeiRef.current = "0";

    if (incomingClearTimeoutRef.current) {
      clearTimeout(incomingClearTimeoutRef.current);
      incomingClearTimeoutRef.current = null;
    }
    if (blockSubRef.current?.unsubscribe) {
      try {
        blockSubRef.current.unsubscribe();
      } catch (_) {}
      blockSubRef.current = null;
    }
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  // Public API
  return useMemo(
    () => ({
      web3,
      providerType,
      address,
      isConnected: Boolean(address),
      chainId,
      networkLabel: networkLabelFromChainId(chainId),
      balanceEth,
      isConnecting,
      connect,
      refreshBalance,
      sendEth,
      shortenAddress,
      lastIncomingIncreaseEth,
      networkLabelFromChainId,
      disconnect,
    }),
    [
      web3,
      providerType,
      address,
      chainId,
      balanceEth,
      isConnecting,
      connect,
      refreshBalance,
      sendEth,
      lastIncomingIncreaseEth,
      disconnect,
    ]
  );
}
