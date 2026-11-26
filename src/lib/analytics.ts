/** Tracking IDs for Abhimantrit storefront (Meta + Google). */

export const META_PIXEL_ID = "944237025082108";
export const GA_MEASUREMENT_ID = "G-DX8HY2BPPQ";
export const GOOGLE_ADS_ID = "AW-18516618533";

export const GOOGLE_ADS_PURCHASE_SEND_TO =
  "AW-18516618533/6PbbCOzl654dEKXatP1E";
export const GOOGLE_ADS_ADD_TO_CART_SEND_TO =
  "AW-18516618533/BLNACMmo9J4dEKXatP1E";

export const GOOGLE_SITE_VERIFICATION =
  "1q0gOV2hzSM-mjWuFSl5cAj8uYK3Sp7iKRqlzXzgDxA";
export const FACEBOOK_DOMAIN_VERIFICATION =
  "yp1oyayxkxu6rfiog6ta8dz7qjh2td";

export function trackGoogleAdsAddToCart() {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", "conversion", {
    send_to: GOOGLE_ADS_ADD_TO_CART_SEND_TO,
    value: 1.0,
    currency: "INR",
  });
}

export function trackGoogleAdsPurchase(transactionId: string) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", "conversion", {
    send_to: GOOGLE_ADS_PURCHASE_SEND_TO,
    transaction_id: transactionId || "",
  });
}

export function trackMetaPageView() {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  window.fbq("track", "PageView");
}

/** Meta standard event — fires on every successful new cart line. */
export function trackMetaAddToCart(opts?: {
  value?: number;
  currency?: string;
  content_ids?: string[];
  content_name?: string;
}) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  const payload: Record<string, unknown> = {
    currency: opts?.currency || "INR",
  };
  if (typeof opts?.value === "number" && Number.isFinite(opts.value)) {
    payload.value = opts.value;
  }
  if (opts?.content_ids?.length) payload.content_ids = opts.content_ids;
  if (opts?.content_name) payload.content_name = opts.content_name;
  window.fbq("track", "AddToCart", payload);
}

/** Meta standard Purchase — once per order (caller guards duplicates). */
export function trackMetaPurchase(opts: {
  transactionId: string;
  value?: number;
  currency?: string;
}) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  const payload: Record<string, unknown> = {
    currency: opts.currency || "INR",
  };
  if (opts.transactionId) payload.order_id = opts.transactionId;
  if (typeof opts.value === "number" && Number.isFinite(opts.value)) {
    payload.value = opts.value;
  } else {
    // Meta expects value on Purchase; 0 keeps the event valid when total is unknown
    payload.value = 0;
  }
  window.fbq("track", "Purchase", payload);
}

/** Google Ads + Meta AddToCart together. */
export function trackAddToCart(opts?: {
  value?: number;
  currency?: string;
  content_ids?: string[];
  content_name?: string;
}) {
  trackGoogleAdsAddToCart();
  trackMetaAddToCart(opts);
}

/** Google Ads + Meta Purchase together. */
export function trackPurchase(transactionId: string, value?: number) {
  trackGoogleAdsPurchase(transactionId);
  trackMetaPurchase({ transactionId, value, currency: "INR" });
}
