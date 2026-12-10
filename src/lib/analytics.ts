/** Tracking IDs for Siddhmantrit storefront (Meta + Google). */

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

const PURCHASE_VALUE_KEY = "abhimantrit-purchase-value";

export type AnalyticsItem = {
  item_id: string;
  item_name: string;
  price?: number;
  quantity?: number;
  item_variant?: string;
};

type CartTrackOpts = {
  value?: number;
  currency?: string;
  content_ids?: string[];
  content_name?: string;
  items?: AnalyticsItem[];
};

function currencyOf(opts?: { currency?: string }) {
  return opts?.currency || "INR";
}

function gtagReady() {
  return typeof window !== "undefined" && typeof window.gtag === "function";
}

function fbqReady() {
  return typeof window !== "undefined" && typeof window.fbq === "function";
}

/** Persist order total so Purchase can fire with a real value after redirect. */
export function stashPurchaseValue(value: number) {
  if (typeof window === "undefined") return;
  if (!Number.isFinite(value) || value < 0) return;
  try {
    sessionStorage.setItem(PURCHASE_VALUE_KEY, String(value));
  } catch {
    /* private mode */
  }
}

export function consumePurchaseValue(): number | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = sessionStorage.getItem(PURCHASE_VALUE_KEY);
    if (raw == null) return undefined;
    sessionStorage.removeItem(PURCHASE_VALUE_KEY);
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  } catch {
    return undefined;
  }
}

/** Google Ads conversion — keep event name `conversion` (Ads requirement). */
export function trackGoogleAdsAddToCart(opts?: { value?: number; currency?: string }) {
  if (!gtagReady()) return;
  const value =
    typeof opts?.value === "number" && Number.isFinite(opts.value) ? opts.value : 1.0;
  window.gtag("event", "conversion", {
    send_to: GOOGLE_ADS_ADD_TO_CART_SEND_TO,
    value,
    currency: currencyOf(opts),
  });
}

export function trackGoogleAdsPurchase(opts: {
  transactionId: string;
  value?: number;
  currency?: string;
}) {
  if (!gtagReady()) return;
  const payload: Record<string, unknown> = {
    send_to: GOOGLE_ADS_PURCHASE_SEND_TO,
    transaction_id: opts.transactionId || "",
    currency: currencyOf(opts),
  };
  if (typeof opts.value === "number" && Number.isFinite(opts.value)) {
    payload.value = opts.value;
  }
  window.gtag("event", "conversion", payload);
}

/** GA4 recommended ecommerce — shows as `add_to_cart` in Events. */
export function trackGA4AddToCart(opts?: CartTrackOpts) {
  if (!gtagReady()) return;
  const payload: Record<string, unknown> = {
    currency: currencyOf(opts),
  };
  if (typeof opts?.value === "number" && Number.isFinite(opts.value)) {
    payload.value = opts.value;
  }
  if (opts?.items?.length) payload.items = opts.items;
  window.gtag("event", "add_to_cart", payload);
}

/** GA4 recommended ecommerce — shows as `purchase` in Events. */
export function trackGA4Purchase(opts: {
  transactionId: string;
  value?: number;
  currency?: string;
  items?: AnalyticsItem[];
}) {
  if (!gtagReady()) return;
  const payload: Record<string, unknown> = {
    transaction_id: opts.transactionId || "",
    currency: currencyOf(opts),
  };
  if (typeof opts.value === "number" && Number.isFinite(opts.value)) {
    payload.value = opts.value;
  }
  if (opts.items?.length) payload.items = opts.items;
  window.gtag("event", "purchase", payload);
}

/** GA4 — Proceed to checkout click. */
export function trackGA4BeginCheckout(opts?: CartTrackOpts) {
  if (!gtagReady()) return;
  const payload: Record<string, unknown> = {
    currency: currencyOf(opts),
  };
  if (typeof opts?.value === "number" && Number.isFinite(opts.value)) {
    payload.value = opts.value;
  }
  if (opts?.items?.length) payload.items = opts.items;
  window.gtag("event", "begin_checkout", payload);
}

/** GA4 — Wishlist heart click. */
export function trackGA4AddToWishlist(opts?: CartTrackOpts) {
  if (!gtagReady()) return;
  const payload: Record<string, unknown> = {
    currency: currencyOf(opts),
  };
  if (typeof opts?.value === "number" && Number.isFinite(opts.value)) {
    payload.value = opts.value;
  }
  if (opts?.items?.length) payload.items = opts.items;
  window.gtag("event", "add_to_wishlist", payload);
}

export function trackMetaPageView() {
  if (!fbqReady()) return;
  window.fbq("track", "PageView");
}

/** Meta standard event — fires on every successful new cart line. */
export function trackMetaAddToCart(opts?: CartTrackOpts) {
  if (!fbqReady()) return;
  const payload: Record<string, unknown> = {
    currency: currencyOf(opts),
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
  if (!fbqReady()) return;
  const payload: Record<string, unknown> = {
    currency: currencyOf(opts),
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

export function trackMetaInitiateCheckout(opts?: CartTrackOpts) {
  if (!fbqReady()) return;
  const payload: Record<string, unknown> = {
    currency: currencyOf(opts),
  };
  if (typeof opts?.value === "number" && Number.isFinite(opts.value)) {
    payload.value = opts.value;
  }
  if (opts?.content_ids?.length) payload.content_ids = opts.content_ids;
  if (opts?.content_name) payload.content_name = opts.content_name;
  window.fbq("track", "InitiateCheckout", payload);
}

export function trackMetaAddToWishlist(opts?: CartTrackOpts) {
  if (!fbqReady()) return;
  const payload: Record<string, unknown> = {
    currency: currencyOf(opts),
  };
  if (typeof opts?.value === "number" && Number.isFinite(opts.value)) {
    payload.value = opts.value;
  }
  if (opts?.content_ids?.length) payload.content_ids = opts.content_ids;
  if (opts?.content_name) payload.content_name = opts.content_name;
  window.fbq("track", "AddToWishlist", payload);
}

/** Google Ads conversion + GA4 `add_to_cart` + Meta AddToCart. */
export function trackAddToCart(opts?: CartTrackOpts) {
  trackGoogleAdsAddToCart(opts);
  trackGA4AddToCart(opts);
  trackMetaAddToCart(opts);
}

/** Google Ads conversion + GA4 `purchase` + Meta Purchase. */
export function trackPurchase(transactionId: string, value?: number) {
  const resolved =
    typeof value === "number" && Number.isFinite(value)
      ? value
      : consumePurchaseValue();
  trackGoogleAdsPurchase({
    transactionId,
    value: resolved,
    currency: "INR",
  });
  trackGA4Purchase({
    transactionId,
    value: resolved,
    currency: "INR",
  });
  trackMetaPurchase({ transactionId, value: resolved, currency: "INR" });
}

/** Cart → checkout click: GA4 `begin_checkout` + Meta InitiateCheckout. */
export function trackBeginCheckout(opts?: CartTrackOpts) {
  trackGA4BeginCheckout(opts);
  trackMetaInitiateCheckout(opts);
}

/** Wishlist click: GA4 `add_to_wishlist` + Meta AddToWishlist. */
export function trackAddToWishlist(opts?: CartTrackOpts) {
  trackGA4AddToWishlist(opts);
  trackMetaAddToWishlist(opts);
}
