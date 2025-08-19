import React, { useState } from "react";
import { useWallet } from "../../context/WalletContext";
import { weiGte } from "../../utils/wei";

export default function SendEthForm({ wallet: walletProp }) {
  const walletFromContext = useWallet();
  const wallet = walletProp || walletFromContext;
  const { web3, providerType, address, sendEth } = wallet;
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle"); // idle | pending | success | error
  const [txHash, setTxHash] = useState("");

  const canSend = providerType === "metamask" && Boolean(address);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setTxHash("");

    if (!web3) {
      setError("Web3 not initialized");
      return;
    }
    if (!web3.utils.isAddress(to)) {
      setError("Invalid recipient address");
      return;
    }
    const amountNum = Number(amount);
    if (!amount || Number.isNaN(amountNum) || amountNum <= 0) {
      setError("Amount must be a positive number");
      return;
    }
    if (!canSend) {
      setError("Sending disabled without MetaMask connection");
      return;
    }

    try {
      setStatus("pending");
      // Stronger balance check using wei to avoid float issues
      const requiredWei = web3.utils.toWei(String(amount), "ether");
      const currentWei = await web3.eth.getBalance(address);
      if (!weiGte(currentWei, requiredWei)) {
        setStatus("idle");
        setError("Insufficient balance");
        return;
      }
      const checksumTo = web3.utils.toChecksumAddress(to);
      const hash = await sendEth(checksumTo, amount);
      setTxHash(hash || "");
      setStatus("success");
      setAmount("");
    } catch (err) {
      setStatus("error");
      setError(err && err.message ? err.message : String(err));
    }
  };

  return (
    <div className="card" style={{ maxWidth: 560, margin: "16px auto" }}>
      <div className="card-body">
        <h5 className="card-title">Send ETH</h5>
        <form onSubmit={onSubmit}>
          <div className="form-group mb-2">
            <label>Recipient address</label>
            <input
              type="text"
              className="form-control"
              placeholder="0x..."
              value={to}
              onChange={(e) => setTo(e.target.value.trim())}
            />
          </div>
          <div className="form-group mb-2">
            <label>Amount (ETH)</label>
            <input
              type="number"
              min="0"
              step="any"
              className="form-control"
              placeholder="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          {error && (
            <div className="alert alert-danger py-2" role="alert">
              {error}
            </div>
          )}
          {status === "success" && (
            <div className="alert alert-success py-2" role="alert">
              Sent!{" "}
              {txHash ? (
                <span>
                  Tx: <code>{txHash}</code>
                </span>
              ) : null}
            </div>
          )}
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!canSend || status === "pending"}
          >
            {status === "pending" ? "Sending…" : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
