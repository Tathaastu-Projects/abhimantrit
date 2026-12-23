export type ProductCategory =
  | "crystal-bracelets"
  | "rudraksha"
  | "crystal-anklets"
  | "tumbles"
  | "crystal-trees"
  | "pyramids"
  | "loose-stones"
  | "mala"
  | "photo-frames"
  | "other";

export type Intention =
  | "Peace"
  | "Wealth"
  | "Health"
  | "Protection"
  | "Relationship"
  | "Success"
  | "Spirituality";

export type ProductImage = {
  url: string;
  alt?: string;
  isPrimary?: boolean;
};

export type ProductVariant = {
  _id?: string;
  sku?: string;
  label: string;
  mukhi?: string;
  size?: string;
  weight?: string;
  material?: string;
  color?: string;
  mrp: number;
  salePrice: number;
  quantity: number;
  isActive: boolean;
};

export type ProductAttributes = {
  face?: string;
  stone?: string;
  shape?: string;
  weight?: string;
  gender?: string;
  color?: string;
  occasion?: string;
  zodiac?: string;
  material?: string;
  mukhi?: string;
  jewelryType?: string;
  planet?: string;
  origin?: string;
};

export type ProductContentSections = {
  shopByRashi?: string;
  keyBenefits?: string;
  whyToWear?: string;
  howToWear?: string;
  dharanVidhi?: string;
  whyToUse?: string;
  howToUse?: string;
  sthapitVidhi?: string;
  bestDayToWear?: string;
  productSpecification?: string;
  careInstructions?: string;
  packaging?: string;
  shippingReturnPolicy?: string;
  returnExchange?: string;
};

/** Per-product Amazon-style A+ modules (Admin → Products → A+ Content). */
export type APlusModuleType = "banner" | "imageText" | "features" | "benefitGrid";

export type APlusModuleItem = {
  imageUrl?: string;
  title?: string;
  body?: string;
};

export type APlusModule = {
  id: string;
  type: APlusModuleType;
  title?: string;
  subtitle?: string;
  body?: string;
  imageUrl?: string;
  imageAlt?: string;
  imagePosition?: "left" | "right";
  items?: APlusModuleItem[];
};

/** Vertical product videos for the PDP "Watch and Shop" strip (Admin → Products → Product videos). */
export type ProductVideo = {
  id?: string;
  url: string;
  posterUrl?: string;
  title?: string;
  isActive?: boolean;
};

export type StoreProduct = {
  _id: string;
  title: string;
  slug: string;
  sku?: string;
  shortDescription?: string;
  description?: string;
  category: ProductCategory;
  images: ProductImage[];
  mrp: number;
  salePrice: number;
  quantity: number;
  lowStockThreshold?: number;
  variants: ProductVariant[];
  status?: "draft" | "listed" | "unlisted";
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  intentions: Intention[];
  hoverDetails?: { label: string }[];
  attributes?: ProductAttributes;
  seo?: { metaTitle?: string; metaDescription?: string };
  tags?: string[];
  /** Product-detail FAQs (admin). Empty / missing → hide FAQ section. */
  faqs?: { question: string; answer: string }[];
  /** Accordion content blocks on the product page (admin). */
  contentSections?: ProductContentSections;
  /** Visual A+ story modules — product-wise only. */
  aPlusModules?: APlusModule[];
  videos?: ProductVideo[];
  /** Curated cross-sell product ids (admin). */
  boughtTogetherProductIds?: string[];
  /** Populated by store API when available. */
  boughtTogether?: StoreProduct[];
  weightCarat?: number;
  weightRatti?: number;
  ratingAvg?: number;
  ratingCount?: number;
  discountPercent?: number;
  totalStock?: number;
  isLowStock?: boolean;
  effectiveSalePrice?: number;
  effectiveMrp?: number;
  effectiveStock?: number;
  effectiveDiscountPercent?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type Pagination = {
  total: number;
  page: number;
  limit: number;
  pages: number;
};

export type FacetValue = {
  value: string;
  count: number;
  label?: string;
};

export type CatalogFacets = {
  category?: FacetValue[];
  intention?: FacetValue[];
  stone?: FacetValue[];
  color?: FacetValue[];
  shape?: FacetValue[];
  gender?: FacetValue[];
  material?: FacetValue[];
  mukhi?: FacetValue[];
  jewelryType?: FacetValue[];
  zodiac?: FacetValue[];
  occasion?: FacetValue[];
  planet?: FacetValue[];
  availability?: FacetValue[];
  tags?: FacetValue[];
  origin?: FacetValue[];
  price?: { min: number; max: number };
};

export type CatalogParams = {
  category?: string;
  categories?: string;
  intention?: string;
  intentions?: string;
  stone?: string;
  color?: string;
  shape?: string;
  gender?: string;
  material?: string;
  mukhi?: string;
  jewelryType?: string;
  zodiac?: string;
  occasion?: string;
  planet?: string;
  origin?: string;
  tags?: string;
  tag?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  minCarat?: string | number;
  maxCarat?: string | number;
  minRatti?: string | number;
  maxRatti?: string | number;
  inStock?: string | boolean;
  onSale?: string | boolean;
  featured?: string | boolean;
  bestSeller?: string | boolean;
  isNewArrival?: string | boolean;
  q?: string;
  sort?: string;
  page?: string | number;
  limit?: string | number;
  includeFacets?: string | boolean;
};

export type StoreCustomer = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  addresses?: unknown[];
  createdAt?: string;
};

export type StoreOrderItem = {
  productId?: string;
  slug?: string;
  title?: string;
  image?: string;
  variantId?: string | null;
  variantLabel?: string;
  sku?: string;
  quantity?: number;
  unitMrp?: number;
  unitSalePrice?: number;
  lineTotal?: number;
};

export type StoreOrder = {
  _id: string;
  orderNumber: string;
  status: string;
  paymentMethod?: string;
  paymentStatus?: string;
  pricing?: {
    subtotal?: number;
    discount?: number;
    shipping?: number;
    total?: number;
  };
  items?: StoreOrderItem[];
  shippingAddress?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
  shipping?: {
    carrier?: string;
    waybill?: string;
    trackingUrl?: string;
    carrierStatus?: string;
    expectedDelivery?: string | null;
  };
  customer?: { name?: string; phone?: string; email?: string };
  createdAt?: string;
  updatedAt?: string;
  deliveredAt?: string;
  cancelledAt?: string | null;
  cancelledBy?: string;
  cancellationReason?: string;
  refundStatus?: string;
  refundedAmountInr?: number;
  canCancel?: boolean;
};

export type StoreCancelReason =
  | "ordered_by_mistake"
  | "changed_mind"
  | "found_better_price"
  | "delivery_delay"
  | "wrong_address"
  | "payment_change"
  | "other";

export type StoreReturnType = "return" | "replace";
export type StoreReturnReason =
  | "damaged"
  | "defective"
  | "incorrect"
  | "missing"
  | "other";
export type StoreReturnStatus =
  | "pending"
  | "reviewing"
  | "approved"
  | "rejected"
  | "completed";

export type StoreReturnRequest = {
  id: string;
  type: StoreReturnType;
  reason: StoreReturnReason;
  status: StoreReturnStatus;
  orderId: string;
  orderNumber: string;
  productId: string;
  productTitle: string;
  variantLabel?: string;
  quantity: number;
  notes?: string;
  adminNote?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type StoreReview = {
  _id: string;
  productSlug: string;
  name: string;
  rating: number;
  title?: string;
  body?: string;
  createdAt?: string;
};

export type StoreBanner = {
  _id: string;
  title: string;
  titleLine2?: string;
  subtitle?: string;
  key?: string;
  imageUrl?: string;
  category?: string;
  ctaLabel?: string;
  ctaHref?: string;
  sortOrder?: number;
  isActive?: boolean;
};

export type StoreBlogPost = {
  _id: string;
  slug: string;
  title: string;
  excerpt?: string;
  content?: string;
  coverImage?: string;
  videoUrl?: string;
  playbackUrl?: string;
  author?: string;
  tags?: string[];
  publishedAt?: string;
  seo?: { metaTitle?: string; metaDescription?: string };
  status?: string;
};

export type StoreCmsPage = {
  _id: string;
  slug: string;
  title: string;
  content?: string;
  isActive?: boolean;
};

export type CouponValidation = {
  code: string;
  type: string;
  value: number;
  discount: number;
  description?: string;
};

export type WishlistItem = {
  _id?: string;
  productId: string | { _id: string };
  productSlug?: string;
  title?: string;
  image?: string;
  salePrice?: number;
  product?: StoreProduct;
  createdAt?: string;
};

export type CatalogResponse = {
  success: boolean;
  data: StoreProduct[];
  pagination: Pagination;
  priceStats?: { minPrice: number; maxPrice: number };
  appliedFilters?: Record<string, unknown>;
  sortOptions?: { value: string; label: string }[];
  facets?: CatalogFacets;
  message?: string;
};

export type MenuLink = {
  label: string;
  href: string;
  badge?: string;
  /** "subheading" renders as a bold collection link inside a column */
  kind?: "subheading";
};
/** `title` may be empty (links only); `href` makes the title a link to a collection page. */
export type MenuColumn = { title: string; href?: string; links: MenuLink[] };
export type MenuItem = {
  id: string;
  label: string;
  href: string;
  columns?: MenuColumn[];
  /** "mega" = wide multi-category panel (Shop All) */
  layout?: "mega";
};

export type StoreMenu = {
  primary: MenuItem[];
  utility?: MenuLink[];
};

export type PageSeo = {
  metaTitle?: string;
  metaDescription?: string;
};

export type StoreMeta = {
  categories: string[];
  intentions: Intention[];
  zodiacSigns: string[];
  paymentMethods: string[];
  currency: string;
  trustBadges: { id: string; label: string; description?: string }[];
  support?: { email?: string; phone?: string };
  logoUrl?: string;
  sortOptions?: { value: string; label: string }[];
  /** SEO by page key: home, shop, about, blog, … (managed in Admin → Home Page → SEO) */
  seo?: Record<string, PageSeo>;
  /** Top utility header bar phrases (Admin → Home Page → Top header bar) */
  headerBar?: string[];
  /** Storefront video playback speed (Admin → Home Page → Video speed) */
  videoSpeed?: { preset?: string; rate?: number };
};

export type CollectionDetail = {
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  seo?: { metaTitle?: string; metaDescription?: string };
  trustBadges?: { id: string; label: string }[];
  comparisonTable?: {
    headers?: string[];
    rows?: string[][];
  };
  faqs?: { question: string; answer: string }[];
  defaultFilters?: Record<string, string>;
};

export type HomeIntention = {
  id: string;
  label: string;
  href: string;
  color?: string;
  icon?: string;
  /** Admin-uploaded icon (Home Page → Shop by Intention icons). Never a product photo. */
  image?: string;
  description?: string;
};

export type HomeCategoryCard = {
  id: string;
  label: string;
  href: string;
  productCount?: number;
  image?: string;
};

export type HomeZodiac = {
  id?: string;
  label: string;
  href: string;
};

export type HomeConsultCta = {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

export type CategoryTile = {
  id: string;
  label: string;
  href: string;
  image: string;
  area: string;
  underline?: boolean;
  width?: number;
  height?: number;
};

export type ScreenToSpaceItem = {
  id: string;
  overlayTag?: string;
  videoUrl?: string;
  imageUrl?: string;
  /** Shop category tab slug — click navigates to `/{categorySlug}` */
  categorySlug?: string;
  categoryLabel?: string;
  /** Canonical path e.g. `/rudraksha` */
  categoryHref?: string;
  isActive?: boolean;
  /** Latest products in this reel’s category (home API attaches up to 5) */
  products?: StoreProduct[];
};

export type ScreenToSpaceSection = {
  title?: string;
  subtitle?: string;
  isActive?: boolean;
  items?: ScreenToSpaceItem[];
};

export type HomeHeroVideo = {
  enabled?: boolean;
  videoUrl?: string;
  posterUrl?: string;
  headline?: string;
  subheadline?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

export type HomeContent = {
  banners: StoreBanner[];
  homeSliderManaged?: boolean;
  /** Full-screen looping background video (Admin → Home Page → Hero video) */
  homeHeroVideo?: HomeHeroVideo;
  categoryTiles?: CategoryTile[];
  featuredFinds?: {
    eyebrow?: string;
    title?: string;
    videoUrl?: string;
    imageUrl?: string;
    imageLabel?: string;
    points?: string[];
    ctaLabel?: string;
    ctaHref?: string;
  };
  screenToSpace?: ScreenToSpaceSection;
  aboutSection?: {
    image?: string;
    intro?: string;
    width?: number;
    height?: number;
    videoUrl?: string;
    playbackUrl?: string;
    features?: {
      id: string;
      title: string;
      description: string;
      icon?: "badge" | "ritual" | "check" | "star";
      image?: string;
      videoUrl?: string;
      playbackUrl?: string;
    }[];
  };
  /** Four circular steps after 3D explorer (Admin → Home Page → How Siddhmantrit) */
  howAbhimantrit?: {
    enabled?: boolean;
    title?: string;
    steps?: { id: string; title: string; image?: string }[];
  };
  trustBadges?: { id: string; label: string; description?: string }[];
  intentions?: HomeIntention[];
  categories?: HomeCategoryCard[];
  zodiacSigns?: HomeZodiac[] | string[];
  carousels?: {
    featured?: StoreProduct[];
    bestsellers?: StoreProduct[];
    newArrivals?: StoreProduct[];
  };
  /** One sample product per intention for Shop By Intention */
  intentionProducts?: Record<string, StoreProduct>;
  rashiProducts?: StoreProduct[];
  /** Per-sign logos for Rashi Bracelets Collection (Admin → Home Page → Rashi bracelet logos) */
  rashiLogos?: {
    id: string;
    name: string;
    english: string;
    hindi?: string;
    logo?: string;
    effectiveLogo?: string;
  }[];
  /** Dark green auto-scroll strip under hero (Admin → Home Page → Hero ticker) */
  heroTicker?: string[];
  latestProducts?: StoreProduct[];
  latestBlogs: StoreBlogPost[];
  testimonials?: { quote: string; name: string; imageUrl?: string; videoUrl?: string; playbackUrl?: string }[];
  faqs?: { question: string; answer: string }[];
  consultCta?: HomeConsultCta;
  faqPage?: StoreCmsPage | null;
  stats?: { listedProducts?: number; categoryCounts?: Record<string, number> };
};

