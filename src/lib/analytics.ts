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
