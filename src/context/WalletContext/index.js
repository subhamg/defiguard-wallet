import React, { createContext, useContext } from "react";
import useWeb3Wallet from "../../hooks/useWeb3Wallet";

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const wallet = useWeb3Wallet();
  return (
    <WalletContext.Provider value={wallet}>{children}</WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return ctx;
}
