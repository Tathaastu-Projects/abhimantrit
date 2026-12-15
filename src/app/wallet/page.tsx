import type { Metadata } from "next";
import { WalletRecharge } from "@/components/wallet/WalletRecharge";

export const metadata: Metadata = {
  title: "Wallet | Siddhmantrit",
  description: "Recharge your Siddhmantrit wallet and get extra cash on selected packs.",
};

export default function WalletPage() {
  return (
    <div className="min-h-[70vh] bg-cream">
      <WalletRecharge />
    </div>
  );
}
