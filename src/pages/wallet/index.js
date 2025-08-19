import React, { useEffect } from "react";
import Header from "../../components/header";
import Footer from "../../components/footer";
import WalletCard from "../../components/wallet/WalletCard";
import SendEthForm from "../../components/wallet/SendEthForm";
import { useWallet } from "../../context/WalletContext";

function Wallet() {
  const wallet = useWallet();
  const { refreshBalance, address } = wallet;

  useEffect(() => {
    if (address) {
      refreshBalance();
    }
  }, [address, refreshBalance]);

  return (
    <div>
      <div className="header_section">
        <Header />
      </div>
      <div className="container" style={{ paddingTop: 24, paddingBottom: 24 }}>
        <WalletCard wallet={wallet} />
        <SendEthForm wallet={wallet} />
      </div>
      <Footer />
    </div>
  );
}

export default Wallet;
