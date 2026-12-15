import type { Metadata } from "next";
import { WalletPayment } from "@/components/wallet/WalletPayment";

export const metadata: Metadata = {
  title: "Payment Information | Siddhmantrit",
  description: "Complete your Siddhmantrit wallet recharge payment.",
};

export default function WalletPaymentPage() {
  return (
    <div className="min-h-[70vh] bg-cream">
      <WalletPayment />
    </div>
  );
}
