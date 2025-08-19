import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useWallet } from "../../context/WalletContext";

function formatEth(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "0");
  return n.toLocaleString(undefined, { maximumFractionDigits: 6 });
}

function formatDeltaEth(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "0");
  // Show tiny increases clearly without long tails
  return n.toLocaleString(undefined, { maximumFractionDigits: 8 });
}

async function copyToClipboard(text) {
  if (!text) return;
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Fallback for older browsers
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "absolute";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
  } finally {
    document.body.removeChild(ta);
  }
}

function CopyButton({ text, className = "btn btn-sm btn-outline-secondary" }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1200);
    return () => clearTimeout(t);
  }, [copied]);

  const onCopy = useCallback(async () => {
    try {
      await copyToClipboard(text || "");
      setCopied(true);
    } catch (_) {
      // no-op: keep UI quiet if clipboard fails
    }
  }, [text]);

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={onCopy}
        disabled={!text}
        title={copied ? "Copied!" : "Copy to clipboard"}
      >
        {copied ? "Copied" : "Copy"}
      </button>
      {/* Screen-reader friendly live region */}
      <span className="visually-hidden" role="status" aria-live="polite">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </>
  );
}

function MetaMaskNotice() {
  return (
    <div className="alert alert-warning" role="alert">
      MetaMask not detected. Install{" "}
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noreferrer"
        className="alert-link"
      >
        MetaMask
      </a>{" "}
      to connect and send ETH.
    </div>
  );
}

function InfoRow({ label, children }) {
  return (
    <div className="mb-2">
      <div className="text-muted" style={{ fontSize: 12 }}>
        {label}
      </div>
      <div>{children}</div>
    </div>
  );
}

/** ---------- Main Component ---------- */
export default function WalletCard({ wallet: walletProp }) {
  const walletFromContext = useWallet();
  const wallet = walletProp || walletFromContext;

  const {
    address,
    chainId,
    networkLabel,
    balanceEth,
    isConnecting,
    connect,
    disconnect,
    shortenAddress,
    lastIncomingIncreaseEth,
  } = wallet || {};

  const hasMetaMask = typeof window !== "undefined" && Boolean(window.ethereum);

  const connected = Boolean(address);
  const [err, setErr] = useState("");

  const balanceDisplay = useMemo(() => formatEth(balanceEth), [balanceEth]);
  const networkDisplay = useMemo(
    () =>
      chainId
        ? `${networkLabel || "Unknown"} (Chain ID: ${chainId})`
        : "Unknown",
    [chainId, networkLabel]
  );

  const handleConnect = useCallback(async () => {
    setErr("");
    try {
      await connect();
    } catch (e) {
      setErr(e?.message || "Failed to connect wallet.");
    }
  }, [connect]);

  const handleDisconnect = useCallback(() => {
    setErr("");
    try {
      disconnect?.();
    } catch (e) {
      setErr(e?.message || "Failed to disconnect.");
    }
  }, [disconnect]);

  return (
    <div className="row">
      <div
        className="card"
        style={{ maxWidth: 560, margin: "0 auto", marginTop: 24 }}
      >
        <div className="card-body">
          <h5 className="card-title">Wallet</h5>

          {!hasMetaMask && <MetaMaskNotice />}

          {err && (
            <div className="alert alert-danger" role="alert">
              {err}
            </div>
          )}

          {!connected ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleConnect}
              disabled={!hasMetaMask || isConnecting}
            >
              {isConnecting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    aria-hidden="true"
                  />{" "}
                  Connecting…
                </>
              ) : (
                "Connect MetaMask"
              )}
            </button>
          ) : (
            <div>
              <InfoRow label="Status">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <span className="badge text-bg-success">Connected</span>
                </div>
              </InfoRow>

              <InfoRow label="Address">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <code>{shortenAddress(address)}</code>
                  <CopyButton text={address} />
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={handleDisconnect}
                  >
                    Disconnect
                  </button>
                </div>
              </InfoRow>

              <InfoRow label="Network">{networkDisplay}</InfoRow>

              <InfoRow label="Balance">
                <strong>{balanceDisplay}</strong> ETH
              </InfoRow>

              {lastIncomingIncreaseEth != null && (
                <div className="alert alert-success py-2" role="alert">
                  Incoming ETH detected: +
                  {formatDeltaEth(lastIncomingIncreaseEth)} ETH
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
