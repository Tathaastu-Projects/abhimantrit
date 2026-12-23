import { getApiBaseUrl, getApiBaseUrlOrEmpty } from "@/lib/env";
import type {
  CatalogParams,
  CatalogResponse,
  CollectionDetail,
  CouponValidation,
  HomeContent,
  StoreBanner,
  StoreBlogPost,
  StoreCmsPage,
  StoreCustomer,
  StoreMenu,
  StoreMeta,
  StoreOrder,
  StoreProduct,
  StoreReturnReason,
  StoreReturnRequest,
  StoreReturnType,
  StoreReview,
  WishlistItem,
  ProductVideo,
} from "@/types/product";

type ApiResult<T> = {
  success: boolean;
  data: T;
  message?: string;
  pagination?: CatalogResponse["pagination"];
  facets?: CatalogResponse["facets"];
  priceStats?: CatalogResponse["priceStats"];
  sortOptions?: CatalogResponse["sortOptions"];
  appliedFilters?: CatalogResponse["appliedFilters"];
  products?: StoreProduct[];
};

type AuthOpts = {
  token?: string | null;
  guestId?: string | null;
  /** Skip the short server cache so homepage edits show on the next load. */
  fresh?: boolean;
};

function toQuery(params?: Record<string, string | number | boolean | undefined | null>) {
  const q = new URLSearchParams();
  if (!params) return "";
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    q.set(key, String(value));
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

/** Store copy saved before the rename still says Abhimantrit. Show Siddhmantrit. */
function showBrand<T>(value: T): T {
  if (typeof value === "string") return value.replaceAll("Abhimantrit", "Siddhmantrit") as T;
  if (Array.isArray(value)) return value.map((item) => showBrand(item)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) out[key] = showBrand(item);
    return out as T;
  }
  return value;
}

async function apiFetch<T>(path: string, init?: RequestInit, auth?: AuthOpts): Promise<T> {
  const base = getApiBaseUrlOrEmpty() || getApiBaseUrl();
  const isServer = typeof window === "undefined";
  const method = init?.method || "GET";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (auth?.token) headers.Authorization = `Bearer ${auth.token}`;
  if (auth?.guestId) headers["X-Guest-Id"] = auth.guestId;

  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      ...init,
      headers,
      ...(isServer && method === "GET" && !auth?.fresh
        ? { next: { revalidate: 60 } }
        : { cache: "no-store" }),
    });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Network error";
    throw new Error(
      /failed to fetch|networkerror|load failed/i.test(raw)
        ? "Cannot reach payment server. Please refresh and try again."
        : raw,
    );
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const message =
      body && typeof body === "object" && "message" in body
        ? String((body as { message?: string }).message || "Request failed")
        : `Request failed (${res.status})`;
    throw new Error(message);
  }

  return showBrand(body) as T;
}

export function getApiBase() {
  return getApiBaseUrlOrEmpty() || getApiBaseUrl();
}

export async function getStoreMeta(opts?: { fresh?: boolean }): Promise<StoreMeta | null> {
  try {
    const res = await apiFetch<ApiResult<StoreMeta>>(
      "/api/store/meta",
      undefined,
      opts?.fresh ? { fresh: true } : undefined,
    );
    return res.data;
  } catch {
    return null;
  }
}

export async function getBanners(key?: string): Promise<StoreBanner[]> {
  try {
    const query = key ? `?key=${encodeURIComponent(key)}` : "";
    const res = await apiFetch<ApiResult<StoreBanner[]>>(`/api/store/banners${query}`);
    return res.data || [];
  } catch {
    return [];
  }
}

export async function getStoreMenu(): Promise<StoreMenu | null> {
  try {
    const res = await apiFetch<ApiResult<StoreMenu>>("/api/store/menu");
    return res.data;
  } catch {
    return null;
  }
}

const EMPTY_HOME: HomeContent = {
  banners: [],
  homeSliderManaged: false,
  latestBlogs: [],
  intentions: [],
  carousels: { featured: [], bestsellers: [], newArrivals: [] },
  faqs: [],
};

function normalizeHome(data: Partial<HomeContent> | null | undefined): HomeContent {
  if (!data || typeof data !== "object") return EMPTY_HOME;
  return {
    ...EMPTY_HOME,
    ...data,
    banners: data.banners || [],
    homeSliderManaged: Boolean(data.homeSliderManaged),
    homeHeroVideo: data.homeHeroVideo,
    categoryTiles: data.categoryTiles || [],
    aboutSection: data.aboutSection,
    featuredFinds: data.featuredFinds,
    howAbhimantrit: data.howAbhimantrit,
    screenToSpace: data.screenToSpace,
    latestBlogs: data.latestBlogs || [],
    intentions: data.intentions || [],
    intentionProducts: data.intentionProducts || {},
    rashiProducts: data.rashiProducts || [],
    rashiLogos: data.rashiLogos || [],
    heroTicker: data.heroTicker || [],
    latestProducts: data.latestProducts || data.carousels?.newArrivals || [],
    carousels: {
      featured: data.carousels?.featured || [],
      bestsellers: data.carousels?.bestsellers || [],
      newArrivals: data.carousels?.newArrivals || [],
    },
    faqs: data.faqs || [],
  };
}

export async function getHomeContent(
  opts?: { fresh?: boolean; scope?: "above" | "below" | "full" },
): Promise<HomeContent> {
  try {
    const scope = opts?.scope || "full";
    const path =
      scope === "full"
        ? "/api/store/content/home"
        : `/api/store/content/home?scope=${encodeURIComponent(scope)}`;
    const res = await apiFetch<ApiResult<HomeContent> & Partial<HomeContent>>(
      path,
      undefined,
      opts?.fresh ? { fresh: true } : undefined,
    );
    const data = res.data || (res as unknown as HomeContent);
    return normalizeHome(data);
  } catch {
    return EMPTY_HOME;
  }
}

/** First-paint home slice: hero, banners, about, bestsellers. */
export function getHomeAbove(opts?: { fresh?: boolean }) {
  return getHomeContent({ ...opts, scope: "above" });
}

/** Deferred home slice: intention, rashi, featured, blogs, faqs, screen-to-space. */
export function getHomeBelow(opts?: { fresh?: boolean }) {
  return getHomeContent({ ...opts, scope: "below" });
}

export async function getBlogs(page = 1, limit = 12) {
  try {
    const res = await apiFetch<ApiResult<StoreBlogPost[]>>(
      `/api/store/blogs?page=${page}&limit=${limit}`,
      undefined,
      { fresh: true },
    );
    return { posts: res.data || [], pagination: res.pagination };
  } catch {
    return { posts: [] as StoreBlogPost[], pagination: undefined };
  }
}

export async function getAllBlogs() {
  const all: StoreBlogPost[] = [];
  let page = 1;
  let pages = 1;
  do {
    const res = await getBlogs(page, 50);
    all.push(...res.posts);
    pages = res.pagination?.pages || 1;
    page += 1;
  } while (page <= pages);
  return all;
}

export async function getBlogBySlug(slug: string): Promise<StoreBlogPost | null> {
  try {
    const res = await apiFetch<ApiResult<StoreBlogPost>>(
      `/api/store/blogs/${encodeURIComponent(slug)}`,
      undefined,
      {
        fresh: true,
      },
    );
    return res.data;
  } catch {
    return null;
  }
}

export async function getCmsPage(slug: string): Promise<StoreCmsPage | null> {
  try {
    const res = await apiFetch<ApiResult<StoreCmsPage>>(`/api/store/pages/${slug}`);
    return res.data;
  } catch {
    return null;
  }
}

export async function getCatalog(params?: CatalogParams): Promise<CatalogResponse> {
  const query = toQuery(params as Record<string, string | number | boolean | undefined>);
  try {
    return await apiFetch<CatalogResponse>(`/api/store/catalog${query}`);
  } catch (error) {
    return {
      success: false,
      data: [],
      pagination: { total: 0, page: 1, limit: Number(params?.limit || 24), pages: 0 },
      message: error instanceof Error ? error.message : "Failed to load catalog",
    };
  }
}

export async function getCollection(
  slug: string,
  params?: CatalogParams & { withProducts?: boolean; includeFacets?: boolean },
) {
  const query = toQuery({
    withProducts: params?.withProducts ?? true,
    includeFacets: params?.includeFacets ?? true,
    ...(params || {}),
  } as Record<string, string | number | boolean | undefined>);

  try {
    const res = await apiFetch<
      ApiResult<CollectionDetail> & {
        products?: StoreProduct[];
        pagination?: CatalogResponse["pagination"];
        facets?: CatalogResponse["facets"];
      }
    >(`/api/store/collections/${slug}${query}`);

    return {
      collection: res.data,
      products: res.products || [],
      pagination: res.pagination || { total: 0, page: 1, limit: 24, pages: 0 },
      facets: res.facets,
      success: res.success,
    };
  } catch (error) {
    return {
      collection: null,
      products: [] as StoreProduct[],
      pagination: { total: 0, page: 1, limit: 24, pages: 0 },
      facets: undefined,
      success: false,
      message: error instanceof Error ? error.message : "Collection not found",
    };
  }
}

export async function getProductBySlug(slug: string): Promise<StoreProduct | null> {
  try {
    // Short revalidate cache — admin edits appear within ~60s
    const res = await apiFetch<ApiResult<StoreProduct>>(
      `/api/store/products/${encodeURIComponent(slug)}`,
    );
    return res.data;
  } catch {
    try {
      const legacy = await apiFetch<ApiResult<StoreProduct>>(
        `/api/products/public/${encodeURIComponent(slug)}`,
      );
      return legacy.data;
    } catch {
      return null;
    }
  }
}

export async function getRelatedProducts(slug: string, limit = 8): Promise<StoreProduct[]> {
  try {
    const res = await apiFetch<ApiResult<StoreProduct[]>>(
      `/api/store/products/${slug}/related?limit=${limit}`,
    );
    return res.data || [];
  } catch {
    return [];
  }
}

export async function getBoughtTogetherProducts(slug: string, limit = 4): Promise<StoreProduct[]> {
  try {
    const res = await apiFetch<ApiResult<StoreProduct[]>>(
      `/api/store/products/${encodeURIComponent(slug)}/bought-together?limit=${limit}`,
    );
    return res.data || [];
  } catch {
    return [];
  }
}

export async function getPdpCommonVideos(): Promise<{ title?: string; videos: ProductVideo[] }> {
  try {
    const res = await apiFetch<ApiResult<{ title?: string; videos?: ProductVideo[] }>>(
      "/api/store/pdp-common-videos",
    );
    return {
      title: res.data?.title || "",
      videos: Array.isArray(res.data?.videos) ? res.data.videos : [],
    };
  } catch {
    return { title: "", videos: [] };
  }
}

export async function estimateDelivery(pincode: string): Promise<{
  pincode: string;
  serviceable: boolean;
  prepaid?: boolean;
  cod?: boolean;
  daysMin: number | null;
  daysMax: number | null;
  estimatedDate?: string | null;
  city?: string;
  message: string;
  source?: string;
}> {
  const res = await apiFetch<
    ApiResult<{
      pincode: string;
      serviceable: boolean;
      prepaid?: boolean;
      cod?: boolean;
      daysMin: number | null;
      daysMax: number | null;
      estimatedDate?: string | null;
      city?: string;
      message: string;
      source?: string;
    }>
  >(`/api/store/shipping/estimate`, {
    method: "POST",
    body: JSON.stringify({ pincode }),
  });
  return res.data;
}

export async function searchSuggest(q: string, limit = 8) {
  if (!q.trim()) return [];
  try {
    const res = await apiFetch<ApiResult<StoreProduct[]>>(
      `/api/store/search/suggest?q=${encodeURIComponent(q)}&limit=${limit}`,
    );
    return res.data || [];
  } catch {
    return [];
  }
}

export async function registerCustomer(payload: {
  name: string;
  phone: string;
  password: string;
  email?: string;
}) {
  return apiFetch<ApiResult<{ customer: StoreCustomer; token: string }>>(
    "/api/store/auth/register",
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function loginCustomer(payload: {
  password: string;
  phone?: string;
  email?: string;
}) {
  return apiFetch<ApiResult<{ customer: StoreCustomer; token: string }>>(
    "/api/store/auth/login",
    { method: "POST", body: JSON.stringify(payload) },
  );
}

/** Is this mobile already a registered customer? */
export async function checkPhoneRegistered(phone: string) {
  const res = await apiFetch<ApiResult<{ registered: boolean }>>(
    "/api/store/auth/check-phone",
    { method: "POST", body: JSON.stringify({ phone }) },
  );
  return Boolean(res.data?.registered);
}

/**
 * Exchange Firebase phone OTP idToken for a store session JWT.
 * mode "register" creates the account (only after OTP), mode "login" needs an existing account.
 */
export async function loginWithFirebase(payload: {
  idToken: string;
  mode: "register" | "login";
  name?: string;
  email?: string;
  password?: string;
}) {
  return apiFetch<ApiResult<{ customer: StoreCustomer; token: string; isNew?: boolean }>>(
    "/api/store/auth/firebase",
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export type WalletSuggestedPack = {
  amount: number;
  extraPercent: number;
  bonusAmount?: number;
  totalCredit?: number;
  suggestedAmountId?: string;
  popular?: boolean;
};

export type WalletBalance = {
  availableBalance: number;
  totalCredit: number;
  totalDebit: number;
  lastCreditAt?: string | null;
  lastDebitAt?: string | null;
  userId?: string;
};

export type WalletHistoryEntry = {
  entryId: string;
  type: "CREDIT" | "DEBIT";
  amountPaise: number;
  amount: number;
  reason: string;
  reference: string;
  createdAt?: string | null;
  paidAmountPaise?: number | null;
  bonusAmountPaise?: number | null;
  paymentTransactionId?: string | null;
  suggestedAmountId?: string | null;
};

export type WalletHistoryPage = {
  items: WalletHistoryEntry[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  userId?: string;
};

/** Suggested wallet recharge packs (backend proxies remote master_auth). */
export async function getWalletSuggestedAmounts(opts?: {
  token?: string | null;
  pageSize?: number;
  page?: number;
}) {
  const q = toQuery({
    page_size: opts?.pageSize ?? 20,
    page: opts?.page ?? 1,
  });
  return apiFetch<
    ApiResult<{
      packs: WalletSuggestedPack[];
      page: number;
      pageSize: number;
      total: number;
      userId?: string;
    }>
  >(`/api/store/wallet/suggested-amounts${q}`, undefined, { token: opts?.token });
}

export async function getWalletBalance(opts?: { token?: string | null }) {
  return apiFetch<ApiResult<WalletBalance>>("/api/store/wallet/balance", undefined, {
    token: opts?.token,
  });
}

/** Debit wallet (usually done inside order create for paymentMethod=wallet). */
export async function debitWallet(payload: {
  amount: number;
  reason?: string;
  idempotencyKey?: string;
  platform?: string;
}, opts?: { token?: string | null }) {
  return apiFetch<
    ApiResult<{
      entryId: string;
      status: string;
      amount: number;
      availableBalanceAfterDebit: number | null;
      reference: string;
    }>
  >("/api/store/wallet/debit", {
    method: "POST",
    body: JSON.stringify(payload),
  }, { token: opts?.token });
}

export async function getWalletHistory(opts?: {
  token?: string | null;
  pageSize?: number;
  page?: number;
}) {
  const q = toQuery({
    page_size: opts?.pageSize ?? 20,
    page: opts?.page ?? 1,
  });
  return apiFetch<ApiResult<WalletHistoryPage>>(
    `/api/store/wallet/history${q}`,
    undefined,
    { token: opts?.token },
  );
}

/** Start wallet recharge → Easebuzz paymentUrl (master token stays on backend). */
export async function createWalletCheckout(payload: {
  suggestedAmountId: string;
  firstname?: string;
  email?: string;
  phone?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
}, opts?: { token?: string | null }) {
  return apiFetch<
    ApiResult<{
      paymentUrl: string;
      accessKey: string;
      reference: string;
      transactionId: string;
      amount: number;
      currency: string;
      gateway: string;
      gatewayEnvironment: "prod" | "test";
      status: string;
      checkoutState: string;
      checkoutExpiresAt?: string | null;
      suggestedAmountId: string;
      walletRecharge: {
        payableAmount: number;
        bonusAmount: number;
        totalCredit: number;
        bonusPercentage: string;
        suggestedAmountId: string;
      };
      userId?: string;
    }>
  >("/api/store/wallet/checkout", {
    method: "POST",
    body: JSON.stringify(payload),
  }, { token: opts?.token });
}

/** One-screen: balance + packs + history (backend wraps master_auth). */
export async function getWalletSummary(opts?: {
  token?: string | null;
  pageSize?: number;
  page?: number;
  historyPageSize?: number;
  historyPage?: number;
}) {
  const q = toQuery({
    page_size: opts?.pageSize ?? 20,
    page: opts?.page ?? 1,
    history_page_size: opts?.historyPageSize ?? 20,
    history_page: opts?.historyPage ?? 1,
  });
  return apiFetch<
    ApiResult<{
      userId?: string;
      balance: WalletBalance;
      packs: WalletSuggestedPack[];
      page: number;
      pageSize: number;
      total: number;
      history: WalletHistoryPage;
      partial?: { balance?: boolean; packs?: boolean; history?: boolean };
    }>
  >(`/api/store/wallet/summary${q}`, undefined, { token: opts?.token });
}

export async function getMe(token: string) {
  return apiFetch<ApiResult<StoreCustomer>>("/api/store/auth/me", undefined, { token });
}

export async function getMyOrders(token: string) {
  return apiFetch<ApiResult<StoreOrder[]>>("/api/store/auth/orders", undefined, { token });
}

export async function getMyReturns(token: string) {
  return apiFetch<ApiResult<StoreReturnRequest[]>>("/api/store/auth/returns", undefined, {
    token,
  });
}

export async function createReturnRequest(
  token: string,
  payload: {
    type: StoreReturnType;
    reason: StoreReturnReason;
    orderId?: string;
    orderNumber?: string;
    productId?: string;
    quantity?: number;
    notes?: string;
  },
) {
  return apiFetch<ApiResult<StoreReturnRequest>>(
    "/api/store/auth/returns",
    { method: "POST", body: JSON.stringify(payload) },
    { token },
  );
}

export async function getWishlist(auth: AuthOpts) {
  const res = await apiFetch<ApiResult<WishlistItem[]>>("/api/store/wishlist", undefined, auth);
  return res.data || [];
}

export async function addToWishlist(productId: string, auth: AuthOpts) {
  return apiFetch<ApiResult<WishlistItem>>(
    "/api/store/wishlist",
    { method: "POST", body: JSON.stringify({ productId }) },
    auth,
  );
}

export async function removeFromWishlist(productId: string, auth: AuthOpts) {
  return apiFetch<ApiResult<unknown>>(
    `/api/store/wishlist/${productId}`,
    { method: "DELETE" },
    auth,
  );
}

export type StoreCartItem = {
  productId: string;
  slug: string;
  title: string;
  image: string;
  variantId?: string | null;
  variantLabel?: string;
  unitSalePrice: number;
  unitMrp: number;
  gstPercent?: number;
  qty: number;
  maxQty?: number;
};

export async function getCart(auth: AuthOpts) {
  return apiFetch<ApiResult<{ items: StoreCartItem[]; updatedAt?: string | null }>>(
    "/api/store/cart",
    { method: "GET" },
    auth,
  );
}

export async function syncCart(items: StoreCartItem[], auth: AuthOpts) {
  return apiFetch<ApiResult<{ items: StoreCartItem[]; updatedAt?: string | null }>>(
    "/api/store/cart",
    { method: "PUT", body: JSON.stringify({ items }) },
    auth,
  );
}

export async function getProductReviews(slug: string, page = 1) {
  try {
    const res = await apiFetch<ApiResult<StoreReview[]>>(
      `/api/store/products/${slug}/reviews?page=${page}&limit=10`,
    );
    return { reviews: res.data || [], pagination: res.pagination };
  } catch {
    return { reviews: [] as StoreReview[], pagination: undefined };
  }
}

export async function submitProductReview(
  slug: string,
  payload: { rating: number; title?: string; body?: string; name?: string; email?: string },
  token?: string | null,
) {
  return apiFetch<ApiResult<StoreReview>>(
    `/api/store/products/${slug}/reviews`,
    { method: "POST", body: JSON.stringify(payload) },
    { token },
  );
}

export async function validateCoupon(code: string, subtotal: number) {
  return apiFetch<ApiResult<CouponValidation>>("/api/store/coupons/validate", {
    method: "POST",
    body: JSON.stringify({ code, subtotal }),
  });
}

export async function initiateEasebuzzPayment(
  storeOrderId: string,
  paymentToken: string,
  phone?: string,
) {
  return apiFetch<
    ApiResult<{
      paymentUrl: string;
      accessKey: string;
      txnid: string;
      amount: string;
      env: "test" | "prod";
      orderNumber: string;
      storeOrderId: string;
    }>
  >("/api/store/payments/easebuzz/initiate", {
    method: "POST",
    body: JSON.stringify({ storeOrderId, paymentToken, phone }),
  });
}

export async function cancelUnpaidOrder(
  storeOrderId: string,
  paymentToken: string,
  phone?: string,
) {
  return apiFetch<ApiResult<{ orderNumber: string; status: string }>>(
    "/api/store/payments/cancel-unpaid",
    {
      method: "POST",
      body: JSON.stringify({ storeOrderId, paymentToken, phone }),
    },
  );
}

export type StoreOrderResult = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  /** Short-lived HMAC token required for initiate / cancel online payment */
  paymentToken?: string;
  pricing: {
    subtotal: number;
    shipping?: number;
    discount?: number;
    gst?: number;
    total: number;
  };
  items: unknown[];
  customer: { name: string; phone: string };
  createdAt: string;
};

export async function createStoreOrder(
  payload: {
    customer: { name: string; email?: string; phone: string };
    shippingAddress: {
      line1: string;
      line2?: string;
      landmark?: string;
      city: string;
      state: string;
      pincode: string;
      country?: string;
    };
    items: { productId: string; variantId?: string | null; quantity: number }[];
    paymentMethod?: "cod" | "online" | "wallet";
    couponCode?: string;
    notes?: string;
  },
  auth?: AuthOpts,
) {
  return apiFetch<ApiResult<StoreOrderResult>>(
    "/api/store/orders",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    auth,
  );
}

/** Guest / public track — requires checkout phone. */
export async function trackOrder(orderNumber: string, phone: string) {
  return apiFetch<ApiResult<unknown>>(
    `/api/store/orders/${encodeURIComponent(orderNumber)}?phone=${encodeURIComponent(phone)}`,
  );
}

/** Logged-in track — ownership by account (no phone). */
export async function trackMyOrder(orderNumber: string, token: string) {
  return apiFetch<ApiResult<unknown>>(
    `/api/store/auth/orders/${encodeURIComponent(orderNumber)}/track`,
    undefined,
    { token },
  );
}

export type CancelOrderResponse = {
  success: boolean;
  message: string;
  data: StoreOrder;
  refund?: {
    status: "refunded" | "pending" | "not_required" | string;
    method: string;
    amount: number;
    message: string;
  };
};

/** Logged-in customer cancels an order anytime before delivery. */
export async function cancelMyOrder(
  orderNumberOrId: string,
  payload: { reason?: string; notes?: string },
  token: string,
) {
  return apiFetch<CancelOrderResponse>(
    `/api/store/auth/orders/${encodeURIComponent(orderNumberOrId)}/cancel`,
    { method: "POST", body: JSON.stringify(payload) },
    { token },
  );
}

/** Guest (or logged-in) cancels from Track Order anytime before delivery. */
export async function cancelOrderByNumber(
  orderNumber: string,
  payload: { phone?: string; reason?: string; notes?: string },
  token?: string | null,
) {
  return apiFetch<CancelOrderResponse>(
    `/api/store/orders/${encodeURIComponent(orderNumber)}/cancel`,
    { method: "POST", body: JSON.stringify(payload) },
    token ? { token } : undefined,
  );
}

export async function subscribeNewsletter(email: string) {
  return apiFetch<ApiResult<{ email: string }>>("/api/store/newsletter", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function submitConsultation(payload: {
  name: string;
  phone: string;
  email?: string;
  message?: string;
  interest?: string;
}) {
  return apiFetch<ApiResult<unknown>>("/api/store/leads/consultation", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export const FALLBACK_INTENTIONS = [
  "Peace",
  "Wealth",
  "Health",
  "Protection",
  "Relationship",
  "Success",
  "Spirituality",
] as const;

export const FALLBACK_CATEGORIES = [
  "crystal-bracelets",
  "rudraksha",
  "crystal-anklets",
  "tumbles",
  "crystal-trees",
  "pyramids",
  "loose-stones",
  "mala",
  "photo-frames",
  "other",
] as const;

export const FALLBACK_ZODIAC = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;

export const FALLBACK_TRUST = [
  { id: "lab", label: "Lab Certified" },
  { id: "ship", label: "Free Shipping" },
  { id: "cod", label: "Cash on Delivery" },
  { id: "secure", label: "Secure Payments" },
];

//update the api to use the new api