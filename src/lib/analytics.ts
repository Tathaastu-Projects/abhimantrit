/** Tracking IDs for Siddhmantrit storefront (Meta + Google). */

export const META_PIXEL_ID = "944237025082108";
export const GA_MEASUREMENT_ID = "G-DX8HY2BPPQ";
export const GOOGLE_ADS_ID = "AW-18516618533";

export const GOOGLE_ADS_PURCHASE_SEND_TO =
  "AW-18516618533/6PbbCOzl654dEKXatP1E";
export const GOOGLE_ADS_ADD_TO_CART_SEND_TO =
  "AW-18516618533/BLNACMmo9J4dEKXatP1E";

export const GOOGLE_SITE_VERIFICATION =
"hqHCzFB6NYxsT71DO-H6cPvAy511teuS56Ou3EffgNI";

 // "1q0gOV2hzSM-mjWuFSl5cAj8uYK3Sp7iKRqlzXzgDxA";

export const FACEBOOK_DOMAIN_VERIFICATION =
  "jsbcix7vagwql8txpy6t366gesrnf1";

  const PURCHASE_VALUE_KEY = "siddhmantrit-purchase-value";
  const PURCHASE_ITEMS_KEY = "siddhmantrit-purchase-items";
 
//const PURCHASE_VALUE_KEY = "abhimantrit-purchase-value";
//const PURCHASE_ITEMS_KEY = "abhimantrit-purchase-items";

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
  content_type?: string;
  items?: AnalyticsItem[];
};

/** Catalog ID used in Meta/Google feeds — SKU first, then slug, then product id. */
export function catalogContentId(item: {
  sku?: string | null;
  slug?: string | null;
  productId?: string | null;
}): string {
  return String(item.sku || item.slug || item.productId || "").trim();
}

function newEventId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function cookieValue(name: string) {
  if (typeof document === "undefined") return "";
  const hit = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : "";
}

function sendMetaCapi(eventName: string, eventId: string, customData: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  const body = {
    event_name: eventName,
    event_id: eventId,
    event_source_url: window.location.href,
    fbp: cookieValue("_fbp"),
    fbc: cookieValue("_fbc"),
    custom_data: customData,
  };
  try {
    void fetch("/api/store/meta/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    });
  } catch {
    /* CAPI is best-effort; Pixel still fires in the browser */
  }
}

function trackMetaEvent(eventName: string, payload: Record<string, unknown>) {
  const eventId = newEventId();
  if (fbqReady()) {
    window.fbq("track", eventName, payload, { eventID: eventId });
  }
  sendMetaCapi(eventName, eventId, payload);
}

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

export function stashPurchaseItems(items: AnalyticsItem[]) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(PURCHASE_ITEMS_KEY, JSON.stringify(items || []));
  } catch {
    /* private mode */
  }
}

export function consumePurchaseItems(): AnalyticsItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(PURCHASE_ITEMS_KEY);
    if (!raw) return [];
    sessionStorage.removeItem(PURCHASE_ITEMS_KEY);
    const parsed = JSON.parse(raw) as AnalyticsItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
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

function catalogPayload(opts?: CartTrackOpts) {
  const payload: Record<string, unknown> = {
    currency: currencyOf(opts),
    content_type: opts?.content_type || "product",
  };
  if (typeof opts?.value === "number" && Number.isFinite(opts.value)) {
    payload.value = opts.value;
  }
  if (opts?.content_ids?.length) payload.content_ids = opts.content_ids;
  if (opts?.content_name) payload.content_name = opts.content_name;
  if (opts?.items?.length) {
    payload.contents = opts.items.map((item) => ({
      id: item.item_id,
      quantity: item.quantity || 1,
      item_price: item.price,
    }));
    payload.num_items = opts.items.reduce((sum, item) => sum + (item.quantity || 1), 0);
  }
  return payload;
}

/** Meta product-page view — catalog ads use this for remarketing. */
export function trackMetaViewContent(opts?: CartTrackOpts) {
  trackMetaEvent("ViewContent", catalogPayload(opts));
}

/** Meta standard event — fires on every successful new cart line. */
export function trackMetaAddToCart(opts?: CartTrackOpts) {
  trackMetaEvent("AddToCart", catalogPayload(opts));
}

/** Meta standard Purchase — once per order (caller guards duplicates). */
export function trackMetaPurchase(opts: {
  transactionId: string;
  value?: number;
  currency?: string;
  content_ids?: string[];
  items?: AnalyticsItem[];
}) {
  const payload = catalogPayload({
    value: typeof opts.value === "number" && Number.isFinite(opts.value) ? opts.value : 0,
    currency: opts.currency,
    content_ids: opts.content_ids,
    items: opts.items,
  });
  if (opts.transactionId) payload.order_id = opts.transactionId;
  trackMetaEvent("Purchase", payload);
}

export function trackMetaInitiateCheckout(opts?: CartTrackOpts) {
  trackMetaEvent("InitiateCheckout", catalogPayload(opts));
}

export function trackMetaAddToWishlist(opts?: CartTrackOpts) {
  trackMetaEvent("AddToWishlist", catalogPayload(opts));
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
  const items = consumePurchaseItems();
  const contentIds = items.map((item) => item.item_id).filter(Boolean);
  trackGoogleAdsPurchase({
    transactionId,
    value: resolved,
    currency: "INR",
  });
  trackGA4Purchase({
    transactionId,
    value: resolved,
    currency: "INR",
    items,
  });
  trackMetaPurchase({
    transactionId,
    value: resolved,
    currency: "INR",
    content_ids: contentIds,
    items,
  });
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
