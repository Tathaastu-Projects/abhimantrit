"use client";

import Link from "next/link";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { MenuItem, MenuLink, StoreMenu } from "@/types/product";
import { useCartStore } from "@/lib/cart-store";
import { useAuthStore } from "@/lib/auth-store";
import { SearchBox } from "@/components/layout/SearchBox";
import { SeamlessMarquee } from "@/components/ui/SeamlessMarquee";
import { cn } from "@/lib/cn";

/**
 * Keep existing filters (e.g. intention) when applying another (e.g. price).
 * Only overwrites keys present on the menu link.
 */
function mergeMenuHref(
  linkHref: string,
  currentParams: URLSearchParams | null | undefined,
) {
  try {
    const url = new URL(linkHref, "https://abhimantrit.local");
    const nextPath = url.pathname || "/";
    const linkKeys = Array.from(url.searchParams.keys());

    // Bare category link ("All …") — navigate clean
    if (!linkKeys.length) return nextPath;

    const merged = new URLSearchParams(currentParams?.toString() || "");
    merged.delete("page");
    url.searchParams.forEach((value, key) => {
      const v = String(value || "").trim();
      if (!v) merged.delete(key);
      else merged.set(key, v);
    });
    const qs = merged.toString();
    return qs ? `${nextPath}?${qs}` : nextPath;
  } catch {
    return linkHref;
  }
}

/** True when a mega-menu link matches the current category + query filters. */
function isMenuLinkSelected(linkHref: string, pathname: string, searchParams: URLSearchParams) {
  try {
    const url = new URL(linkHref, "https://abhimantrit.local");
    const linkPath = url.pathname.replace(/\/$/, "") || "/";
    const currentPath = pathname.replace(/\/$/, "") || "/";
    if (linkPath !== currentPath && `/shop${linkPath}` !== currentPath) return false;

    const keys = Array.from(url.searchParams.keys());
    if (!keys.length) return false;

    // Price links always compare both bounds (treat missing as empty / 0)
    if (keys.includes("minPrice") || keys.includes("maxPrice")) {
      const wantMin = url.searchParams.get("minPrice") || "0";
      const wantMax = url.searchParams.get("maxPrice") || "";
      const haveMin = searchParams.get("minPrice") || "0";
      const haveMax = searchParams.get("maxPrice") || "";
      const otherKeys = keys.filter((k) => k !== "minPrice" && k !== "maxPrice");
      const priceMatch = wantMin === haveMin && wantMax === haveMax;
      if (!priceMatch) return false;
      if (!otherKeys.length) return true;
    }

    return keys.every((key) => {
      if (key === "minPrice" || key === "maxPrice") return true;
      const want = String(url.searchParams.get(key) || "")
        .trim()
        .toLowerCase();
      const haveRaw = String(searchParams.get(key) || "")
        .trim()
        .toLowerCase();
      if (!want) return !haveRaw;
      if (!haveRaw) return false;
      if (haveRaw.includes(",")) {
        return haveRaw
          .split(",")
          .map((v) => v.trim())
          .includes(want);
      }
      return haveRaw === want;
    });
  } catch {
    return false;
  }
}

const DEFAULT_HEADER_BAR = [
  "💎 Energised Crystals by Dr. Priyanka Singh",
  "✅ X-Ray & Lab-Certified",
  "📦 Free-Insured Worldwide Shipping",
];

type Props = {
  menu: StoreMenu | null;
  logoSrc?: string;
  /** Top utility bar phrases from Admin → Home Page → Top header bar */
  headerBar?: string[];
};

type NavItem = MenuItem & { icon?: "home" };

/** Fallback main nav when menu API is empty */
const MAIN_NAV: NavItem[] = [
  { id: "crystal-bracelets", label: "Crystal Bracelets", href: "/crystal-bracelets" },
  { id: "rudraksha", label: "Rudraksha", href: "/rudraksha" },
  { id: "crystal-anklets", label: "Crystal Anklets", href: "/crystal-anklets" },
  { id: "tumbles", label: "Tumbles", href: "/tumbles" },
  { id: "crystal-trees", label: "Crystal Trees", href: "/crystal-trees" },
  { id: "pyramids", label: "Pyramids", href: "/pyramids" },
  { id: "mala", label: "Mala", href: "/mala" },
  { id: "photo-frames", label: "Photo Frames", href: "/photo-frames" },
];

function useActiveNavId(items: NavItem[]) {
  const pathname = usePathname() || "/";
  return useMemo(() => {
    for (const item of items) {
      const href = item.href.replace(/\/$/, "");
      if (pathname === href || pathname === `/shop${href}` || pathname.startsWith(`${href}?`)) {
        return item.id;
      }
      if (pathname.startsWith(`${href}/`)) return item.id;
    }
    return null;
  }, [items, pathname]);
}

function navLinkClass(active: boolean) {
  return cn(
    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide transition whitespace-nowrap xl:text-[13px]",
    active
      ? "bg-[#F3B754] text-ink font-semibold shadow-sm shadow-[#F3B754]/30"
      : "text-ink hover:bg-mist hover:text-forest",
  );
}

function navLinkClassOverVideo(active: boolean) {
  return cn(
    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide transition whitespace-nowrap xl:text-[13px]",
    active
      ? "bg-[#F3B754] !text-ink font-semibold shadow-sm shadow-[#F3B754]/30"
      : "!text-white hover:bg-white/15 drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)]",
  );
}

export function SiteHeader({ menu, logoSrc, headerBar }: Props) {
  return (
    <Suspense
      fallback={
        <SiteHeaderShell
          menu={menu}
          logoSrc={logoSrc}
          headerBar={headerBar}
          activeId={null}
          isHome={false}
        />
      }
    >
      <SiteHeaderInner menu={menu} logoSrc={logoSrc} headerBar={headerBar} />
    </Suspense>
  );
}

function SiteHeaderInner({ menu, logoSrc, headerBar }: Props) {
  const navItems = useMemo(() => {
    const primary = (menu?.primary?.filter((item) => item?.label && item?.href) || []).map(
      (item) => ({
        ...item,
        // "By Price" dropdown column is not used in any category menu
        columns: item.columns?.filter((col) => !/price/i.test(col.title || "")),
      }),
    );
    return (primary.length ? primary : MAIN_NAV) as NavItem[];
  }, [menu]);
  const activeId = useActiveNavId(navItems);
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  return (
    <SiteHeaderShell
      menu={menu}
      logoSrc={logoSrc}
      headerBar={headerBar}
      activeId={activeId}
      isHome={pathname === "/"}
      navItems={navItems}
      pathname={pathname}
      searchParams={searchParams}
    />
  );
}

function SiteHeaderShell({
  menu: _menu,
  activeId,
  logoSrc = "",
  headerBar,
  isHome = false,
  navItems = MAIN_NAV,
  pathname = "/",
  searchParams,
}: Props & {
  activeId: string | null;
  isHome?: boolean;
  navItems?: NavItem[];
  pathname?: string;
  searchParams?: URLSearchParams | null;
}) {
  const [open, setOpen] = useState(false);
  const [openSub, setOpenSub] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [hasVideoHero, setHasVideoHero] = useState(false);
  const [overVideo, setOverVideo] = useState(false);
  const count = useCartStore((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const customer = useAuthStore((s) => s.customer);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const sync = () => {
      const present = document.documentElement.getAttribute("data-home-video-hero") === "1";
      const active = present && isHome;
      setHasVideoHero(active);
      if (active) setOverVideo(true);
      else setOverVideo(false);
    };
    sync();
    window.addEventListener("abhi:home-video-hero", sync);
    return () => window.removeEventListener("abhi:home-video-hero", sync);
  }, [isHome]);

  useEffect(() => {
    if (!hasVideoHero) {
      setOverVideo(false);
      return;
    }
    const hero = document.getElementById("home-video-hero");
    if (!hero) {
      setOverVideo(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setOverVideo(entry.isIntersecting && entry.intersectionRatio > 0.35);
      },
      { threshold: [0, 0.35, 0.6, 1] },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, [hasVideoHero]);

  const barItems =
    headerBar && headerBar.length
      ? headerBar.map((s) => String(s || "").trim()).filter(Boolean)
      : DEFAULT_HEADER_BAR;

  const transparent = hasVideoHero && overVideo && !open;
  const linkClass = transparent ? navLinkClassOverVideo : navLinkClass;

  return (
    <header
      className={cn(
        "z-50 transition-[background-color,box-shadow,backdrop-filter,border-color] duration-300",
        hasVideoHero
          ? cn("fixed inset-x-0 top-0", transparent ? "bg-transparent" : "bg-white shadow-sm")
          : "sticky top-0 bg-white shadow-sm",
      )}
    >
      {/* Top utility bar — translucent while over home video */}
      <div
        className={cn(
          "hidden sm:block",
          transparent
            ? "border-b border-white/15 bg-black/25 backdrop-blur-md"
            : "border-b border-forest-deep bg-forest",
        )}
      >
        <div className="flex items-center gap-3 px-3 py-1.5 text-[11px] text-white md:gap-4 md:px-6 md:text-xs lg:px-8">
          <SeamlessMarquee
            className="min-w-0 flex-1"
            items={barItems}
            durationSec={42}
            aria-label="Store highlights"
            itemClassName="text-[11px] tracking-wide text-white md:text-xs"
            separatorClassName="mx-2.5 text-white/50"
          />
          <div className="flex shrink-0 items-center justify-end gap-3 whitespace-nowrap tracking-wide text-white">
            <Link href="/account" className="hover:text-white/80">
              Account
            </Link>
            <span className="text-white/40" aria-hidden>
              |
            </span>
            <Link href="/#faq" className="hover:text-white/80">
              Help
            </Link>
            <span className="text-white/40" aria-hidden>
              |
            </span>
            <Link href="/contact" className="hover:text-white/80">
              Contact Us
            </Link>
          </div>
        </div>
      </div>

      {/* Main header row — transparent over home video */}
      <div
        className={cn(
          transparent ? "border-b-0 bg-transparent" : "border-b border-[var(--border)] bg-white",
        )}
      >
        <div className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-2 px-3 py-2.5 sm:px-4 md:gap-3 md:px-6 md:py-3 lg:px-8">
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-full lg:hidden",
                transparent
                  ? "border border-white/40 bg-white/10 text-white"
                  : "border border-[var(--border)] text-ink",
              )}
              aria-label="Open menu"
              onClick={() => setOpen((v) => !v)}
            >
              <MenuIcon />
            </button>
            <Link href="/" prefetch className="shrink-0" aria-label="Abhimantrit home">
              {logoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoSrc}
                  alt="Abhimantrit"
                  width={200}
                  height={56}
                  fetchPriority="high"
                  decoding="async"
                  className={cn(
                    "h-11 w-auto max-w-[12rem] object-contain sm:h-12 md:h-14 md:max-w-[14rem]",
                    transparent && "drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]",
                  )}
                />
              ) : (
                <span
                  className={cn(
                    "font-display text-xl font-semibold tracking-tight sm:text-2xl",
                    transparent ? "text-white" : "text-forest",
                  )}
                >
                  Abhimantrit
                </span>
              )}
            </Link>
          </div>

          <nav
            className="hidden min-w-0 items-center justify-center gap-1 overflow-visible lg:flex xl:gap-1.5"
            aria-label="Category Tabs"
            onMouseLeave={() => setHoverId(null)}
          >
            {navItems.map((item) => {
              const active = activeId === item.id;
              const hasCols = Boolean(item.columns?.some((c) => c.links?.length));
              const showPanel = hoverId === item.id && hasCols;
              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => setHoverId(item.id)}
                >
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    aria-haspopup={hasCols ? "true" : undefined}
                    className={linkClass(active)}
                  >
                    {item.icon === "home" ? <HomeIcon /> : null}
                    {item.label}
                    {hasCols ? <ChevronDown /> : null}
                  </Link>
                  {showPanel ? (
                    <DropdownPanel>
                      {/* Force dark ink on white panel — do not inherit video-header white text */}
                      <div className="rounded-2xl border border-[var(--border)] bg-white p-5 text-[#1a1a1a] shadow-[0_16px_40px_rgba(15,61,46,0.14)]">
                        <MenuColumns
                          item={item}
                          pathname={pathname}
                          searchParams={searchParams}
                        />
                      </div>
                    </DropdownPanel>
                  ) : null}
                </div>
              );
            })}
          </nav>

          <div className="flex items-center justify-end gap-2 sm:gap-2.5">
            <Link
              href="/account"
              className={cn("header-icon-btn hidden sm:inline-flex", transparent && "header-icon-btn--on-video")}
              aria-label="Account"
            >
              <UserIcon />
              {mounted && customer ? (
                <span
                  className={cn(
                    "ml-1 hidden max-w-[4.5rem] truncate text-xs font-semibold 2xl:inline",
                    transparent ? "text-white" : "text-ink",
                  )}
                >
                  {customer.name.split(" ")[0]}
                </span>
              ) : null}
            </Link>
            <Link
              href="/wishlist"
              className={cn("header-icon-btn hidden sm:inline-flex", transparent && "header-icon-btn--on-video")}
              aria-label="Wishlist"
            >
              <HeartIcon />
            </Link>
            <button
              type="button"
              className={cn("header-icon-btn relative", transparent && "header-icon-btn--on-video")}
              aria-label="Cart"
              onClick={() => useCartStore.getState().openDrawer()}
            >
              <CartIcon />
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-forest px-1 text-[10px] font-bold text-white">
                {mounted ? count : 0}
              </span>
            </button>
            <SearchBox
              iconOnly
              placeholder="Search for products, rituals, or remedies..."
              iconButtonClassName={transparent ? "header-icon-btn--on-video" : undefined}
              inputClassName={cn(
                "w-full rounded-full py-2 pl-9 pr-3 text-xs outline-none focus:ring-2",
                transparent
                  ? "border border-white/35 bg-white/15 text-white placeholder:text-white/70 focus:border-white/55 focus:ring-white/20"
                  : "border border-[var(--border)] bg-[#f7f3ec] placeholder:text-ink-soft/80 focus:border-forest/40 focus:ring-forest/10",
              )}
            />
          </div>
        </div>
      </div>

      {open ? (
        <div className="border-b border-[var(--border)] bg-white px-4 py-4 lg:hidden">
          <SearchBox placeholder="Search for products, rituals, or remedies..." />
          <div className="mt-4 grid gap-1">
            {navItems.map((item) => {
              const active = activeId === item.id;
              const hasCols = Boolean(item.columns?.some((c) => c.links?.length));
              const expanded = openSub === item.id;
              return (
                <div key={item.id} className="rounded-xl">
                  <div className="flex items-center gap-1">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-3 text-base font-semibold",
                        active ? "bg-[#F3B754] text-ink" : "text-ink hover:bg-mist",
                      )}
                      onClick={() => setOpen(false)}
                    >
                      {item.icon === "home" ? <HomeIcon /> : null}
                      {item.label}
                    </Link>
                    {hasCols ? (
                      <button
                        type="button"
                        className="rounded-xl px-3 py-3 text-ink-soft"
                        aria-label={`${expanded ? "Hide" : "Show"} ${item.label} subcategories`}
                        onClick={() => setOpenSub(expanded ? null : item.id)}
                      >
                        <ChevronDown className={cn("transition", expanded && "rotate-180")} />
                      </button>
                    ) : null}
                  </div>
                  {hasCols && expanded ? (
                    <div className="mb-2 space-y-3 border-l border-[var(--border)] py-1 pl-4">
                      {(item.columns || []).map((col, ci) => (
                        <div key={col.title || `col-${ci}`}>
                          {col.title ? (
                            <Link
                              href={col.href ? mergeMenuHref(col.href, searchParams) : item.href}
                              className="block text-[11px] font-bold uppercase tracking-[0.12em] text-brass hover:underline"
                              onClick={() => setOpen(false)}
                            >
                              {col.title}
                            </Link>
                          ) : null}
                          <ul className="mt-1 space-y-0.5">
                            {(col.links || []).map((link) => {
                              const selected = searchParams
                                ? isMenuLinkSelected(link.href, pathname, searchParams)
                                : false;
                              const href = mergeMenuHref(link.href, searchParams);
                              return (
                                <li key={`${col.title}-${link.href}-${link.label}`}>
                                  <Link
                                    href={href}
                                    aria-current={selected ? "true" : undefined}
                                    className={cn(
                                      "flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-mist hover:text-forest",
                                      link.kind === "subheading" && "font-semibold",
                                      selected
                                        ? "bg-[#F3B754]/35 font-semibold text-ink"
                                        : "text-ink-soft",
                                    )}
                                    onClick={() => setOpen(false)}
                                  >
                                    <span>{link.label}</span>
                                    {selected ? (
                                      <span className="text-[10px] font-bold uppercase text-forest">
                                        Selected
                                      </span>
                                    ) : null}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
            <Link
              href="/account"
              className="rounded-xl px-3 py-3 text-base font-medium"
              onClick={() => setOpen(false)}
            >
              Account
            </Link>
            <Link
              href="/contact"
              className="rounded-xl px-3 py-3 text-base font-medium"
              onClick={() => setOpen(false)}
            >
              Contact Us
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}

/**
 * Dropdown wrapper: centred under its nav item, then nudged sideways so it never
 * runs past the left/right edge of the screen.
 */
function DropdownPanel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.marginLeft = "0px";
    const rect = el.getBoundingClientRect();
    const edge = 12;
    const vw = document.documentElement.clientWidth;
    let shift = 0;
    if (rect.left < edge) shift = edge - rect.left;
    else if (rect.right > vw - edge) shift = vw - edge - rect.right;
    el.style.marginLeft = `${Math.round(shift)}px`;
  }, []);

  return (
    <div
      ref={ref}
      className="absolute left-1/2 top-full z-[60] w-max max-w-[96vw] -translate-x-1/2 pt-2"
    >
      {children}
    </div>
  );
}

/** One link row inside a desktop dropdown column. */
function MenuLinkRow({
  link,
  pathname,
  searchParams,
}: {
  link: MenuLink;
  pathname: string;
  searchParams?: URLSearchParams | null;
}) {
  const selected = searchParams ? isMenuLinkSelected(link.href, pathname, searchParams) : false;
  const href = mergeMenuHref(link.href, searchParams);
  const isSub = link.kind === "subheading";
  return (
    <li className={isSub ? "pt-1.5 first:pt-0" : undefined}>
      <Link
        href={href}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "flex items-center justify-between gap-2 rounded-md px-1.5 py-1 text-[13px] hover:bg-[#f3efe6] hover:!text-[#1b4332]",
          isSub && "font-semibold",
          selected
            ? "bg-[#F3B754]/35 font-semibold !text-[#1a1a1a] ring-1 ring-[#F3B754]/60"
            : "!text-[#1a1a1a]",
        )}
      >
        <span>{link.label}</span>
        {selected ? (
          <span className="text-[10px] font-bold uppercase tracking-wide text-forest">Selected</span>
        ) : link.badge ? (
          <span className="text-[10px] font-semibold !text-[#c45c26]">{link.badge}</span>
        ) : null}
      </Link>
    </li>
  );
}

/**
 * Desktop dropdown content.
 * - Columns WITH a heading (e.g. "Shop by Crystals"): only the headings are listed; CLICKING a
 *   heading opens a side flyout with its links (PDP / collection). The flyout starts with a
 *   "View all …" link to the collection page.
 * - Columns without a heading (e.g. Tumbles): the links are listed directly.
 */
function MenuColumns({
  item,
  pathname,
  searchParams,
}: {
  item: NavItem;
  pathname: string;
  searchParams?: URLSearchParams | null;
}) {
  const columns = (item.columns || []).filter((c) => c.links?.length);
  const hasHeadings = columns.some((c) => c.title);
  const [active, setActive] = useState<number | null>(null);
  const [flip, setFlip] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  if (!hasHeadings) {
    return (
      <div className="flex items-start gap-8">
        {columns.map((col, i) => (
          <ul key={col.title || `col-${i}`} className="min-w-[8.5rem] space-y-0.5">
            {col.links.map((link) => (
              <MenuLinkRow
                key={`${link.href}-${link.label}`}
                link={link}
                pathname={pathname}
                searchParams={searchParams}
              />
            ))}
          </ul>
        ))}
      </div>
    );
  }

  const toggleFlyout = (index: number) => {
    if (active === index) {
      setActive(null);
      return;
    }
    const rect = boxRef.current?.getBoundingClientRect();
    // Not enough room on the right for the flyout (~19rem)? Open it to the left instead.
    if (rect) setFlip(document.documentElement.clientWidth - rect.right < 340);
    setActive(index);
  };

  const activeCol = active != null ? columns[active] : null;

  return (
    <div ref={boxRef} className="relative min-w-[15rem]">
      <ul className="space-y-0.5">
        {columns.map((col, i) => {
          const isActive = active === i;
          return (
            <li key={col.title || `col-${i}`}>
              <button
                type="button"
                onClick={() => toggleFlyout(i)}
                aria-haspopup="true"
                aria-expanded={isActive}
                className={cn(
                  "flex w-full items-center justify-between gap-6 rounded-md px-2.5 py-2 text-left text-[12px] font-bold uppercase tracking-[0.1em] text-[#8a6a12] hover:bg-[#f3efe6]",
                  isActive && "bg-[#f3efe6]",
                )}
              >
                <span>{col.title}</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  className={cn(flip && "rotate-180")}
                  aria-hidden
                >
                  <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>

      {activeCol ? (
        <div
          className={cn(
            "absolute -top-5 z-10",
            flip ? "right-[calc(100%+1.25rem)] pr-2" : "left-[calc(100%+1.25rem)] pl-2",
          )}
        >
          <div className="max-h-[75vh] min-w-[15rem] max-w-[20rem] overflow-y-auto rounded-2xl border border-[var(--border)] bg-white p-4 text-[#1a1a1a] shadow-[0_16px_40px_rgba(15,61,46,0.14)]">
            {activeCol.href ? (
              <Link
                href={mergeMenuHref(activeCol.href, searchParams)}
                className="mb-2 block rounded-md bg-[#fbf3e1] px-2.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.08em] !text-[#8a6a12] hover:bg-[#f6e8c4]"
              >
                View all {activeCol.title.replace(/^Shop\s+(by\s+)?/i, "")} →
              </Link>
            ) : null}
            <ul className="space-y-0.5">
              {activeCol.links.map((link) => (
                <MenuLinkRow
                  key={`${link.href}-${link.label}`}
                  link={link}
                  pathname={pathname}
                  searchParams={searchParams}
                />
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ChevronDown({ className }: { className?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      className={className}
      aria-hidden
    >
      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5z" strokeLinejoin="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19c1.6-3.6 4.2-5.2 7-5.2s5.4 1.6 7 5.2" strokeLinecap="round" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path
        d="M12 20s-7-4.5-7-10a4.2 4.2 0 0 1 7-3 4.2 4.2 0 0 1 7 3c0 5.5-7 10-7 10z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 6h2l1.2 2M8 8h11l-1.4 8H8.6L7 8" strokeLinejoin="round" />
      <circle cx="10" cy="19" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="17" cy="19" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}
