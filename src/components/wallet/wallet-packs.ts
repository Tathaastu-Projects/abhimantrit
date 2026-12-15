export type WalletPack = {
  amount: number;
  extraPercent: number;
  bonusAmount?: number;
  totalCredit?: number;
  suggestedAmountId?: string;
  popular?: boolean;
};

/** Fallback if remote suggested-amounts is unavailable. */
export const WALLET_PACKS_FALLBACK: WalletPack[] = [
  { amount: 1, extraPercent: 100, bonusAmount: 1, totalCredit: 2 },
  { amount: 100, extraPercent: 100, bonusAmount: 100, totalCredit: 200 },
  { amount: 200, extraPercent: 100, bonusAmount: 200, totalCredit: 400, popular: true },
  { amount: 500, extraPercent: 100, bonusAmount: 500, totalCredit: 1000 },
  { amount: 1000, extraPercent: 15, bonusAmount: 150, totalCredit: 1150 },
  { amount: 2000, extraPercent: 15, bonusAmount: 300, totalCredit: 2300 },
  { amount: 3000, extraPercent: 15, bonusAmount: 450, totalCredit: 3450 },
  { amount: 4000, extraPercent: 17, bonusAmount: 680, totalCredit: 4680 },
  { amount: 8000, extraPercent: 17, bonusAmount: 1360, totalCredit: 9360 },
  { amount: 15000, extraPercent: 20, bonusAmount: 3000, totalCredit: 18000 },
  { amount: 20000, extraPercent: 20, bonusAmount: 4000, totalCredit: 24000 },
  { amount: 50000, extraPercent: 25, bonusAmount: 12500, totalCredit: 62500 },
  { amount: 100000, extraPercent: 25, bonusAmount: 25000, totalCredit: 125000 },
];

/** @deprecated use packs from API; kept for static imports */
export const WALLET_PACKS = WALLET_PACKS_FALLBACK;

export const WALLET_OFFER_CODE = "SIDDHIOFFER100";
export const WALLET_GST_RATE = 0.18;
export const DEFAULT_WALLET_AMOUNT = 100;
export const MIN_WALLET_AMOUNT = 1;

export function findPack(amount: number, packs: WalletPack[] = WALLET_PACKS_FALLBACK) {
  return packs.find((p) => p.amount === amount) || null;
}

export function extraCashForAmount(amount: number, packs: WalletPack[] = WALLET_PACKS_FALLBACK) {
  const pack = findPack(amount, packs);
  if (!pack) return 0;
  if (typeof pack.bonusAmount === "number" && Number.isFinite(pack.bonusAmount)) {
    return Math.round(pack.bonusAmount);
  }
  const percent = pack.extraPercent ?? 0;
  return Math.round((amount * percent) / 100);
}

export function totalCreditForAmount(amount: number, packs: WalletPack[] = WALLET_PACKS_FALLBACK) {
  const pack = findPack(amount, packs);
  if (pack && typeof pack.totalCredit === "number" && Number.isFinite(pack.totalCredit)) {
    return Math.round(pack.totalCredit);
  }
  return amount + extraCashForAmount(amount, packs);
}

export function gstForAmount(amount: number) {
  return Math.round(amount * WALLET_GST_RATE);
}

export function totalPayable(amount: number) {
  return amount + gstForAmount(amount);
}

export function promoLineForAmount(amount: number, packs: WalletPack[] = WALLET_PACKS_FALLBACK) {
  const extra = extraCashForAmount(amount, packs);
  if (!extra) return null;
  return `Get ₹${extra.toLocaleString("en-IN")} Extra on ₹${amount.toLocaleString("en-IN")} recharge!`;
}
