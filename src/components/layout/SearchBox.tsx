"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { searchSuggest } from "@/lib/api";
import { primaryImage, formatINR, productHref } from "@/lib/format";
import type { StoreProduct } from "@/types/product";
import { cn } from "@/lib/cn";

type Props = {
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  /** Extra classes for the collapsed icon-only button */
  iconButtonClassName?: string;
  /** Show only the search icon until clicked/expanded */
  iconOnly?: boolean;
  /** Parent renders the open field itself (keeps the icon from growing in place). */
  onExpand?: () => void;
  /** Close control for a parent-owned open field. */
  onRequestClose?: () => void;
  autoFocus?: boolean;
};

export function SearchBox({
  placeholder = "Search products…",
  className,
  inputClassName,
  iconButtonClassName,
  iconOnly = false,
  onExpand,
  onRequestClose,
  autoFocus = false,
}: Props) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<StoreProduct[]>([]);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(!iconOnly);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) {
        setOpen(false);
        if (onRequestClose) onRequestClose();
        else if (iconOnly && !q.trim()) setExpanded(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [iconOnly, onRequestClose, q]);

  useEffect(() => {
    if (!q.trim()) {
      setHits([]);
      return;
    }
    const t = setTimeout(async () => {
      const data = await searchSuggest(q, 6);
      setHits(data);
      setOpen(true);
    }, 220);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (autoFocus || (expanded && iconOnly)) {
      inputRef.current?.focus();
    }
  }, [autoFocus, expanded, iconOnly]);

  if (iconOnly && !expanded) {
    return (
      <div ref={boxRef} className={cn("relative", className)}>
        <button
          type="button"
          className={cn("header-icon-btn inline-flex", iconButtonClassName)}
          aria-label="Open search"
          onClick={() => (onExpand ? onExpand() : setExpanded(true))}
        >
          <SearchIcon />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={boxRef}
      className={cn(
        "relative",
        className ? null : iconOnly ? "w-[min(18rem,70vw)] sm:w-72" : "w-full max-w-md",
        className,
      )}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!q.trim()) return;
          setOpen(false);
          onRequestClose?.();
          router.push(`/search?q=${encodeURIComponent(q.trim())}`);
        }}
        className="relative"
      >
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft">
          <SearchIcon />
        </span>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => hits.length && setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              if (onRequestClose) onRequestClose();
              else if (iconOnly && !q.trim()) {
                setExpanded(false);
                inputRef.current?.blur();
              }
            }
          }}
          placeholder={placeholder}
          className={
            inputClassName ||
            "w-full rounded-lg border border-[var(--border)] bg-mist py-2 pl-9 pr-3 text-sm outline-none ring-pink/25 focus:ring-2"
          }
          aria-label="Search products"
        />
        {onRequestClose ? (
          <button
            type="button"
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft hover:bg-black/5"
            aria-label="Close search"
            onClick={() => onRequestClose()}
          >
            <CloseIcon />
          </button>
        ) : null}
      </form>

      {open && hits.length > 0 ? (
        <div className="absolute left-0 right-0 top-[calc(100%+0.4rem)] z-50 overflow-hidden rounded-2xl border border-[var(--border)] bg-cream shadow-xl">
          {hits.map((p) => {
            const img = primaryImage(p.images);
            const price = p.effectiveSalePrice ?? p.salePrice;
            return (
              <Link
                key={p._id}
                href={productHref(p)}
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-stone-100/70"
                onClick={() => {
                  setOpen(false);
                  onRequestClose?.();
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.alt} className="h-12 w-12 rounded-lg object-cover" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{p.title}</p>
                  <p className="text-xs text-ink-soft">{formatINR(price)}</p>
                </div>
              </Link>
            );
          })}
          <button
            type="button"
            className="w-full border-t border-[var(--border)] px-3 py-2 text-left text-sm text-temple"
            onClick={() => {
              setOpen(false);
              onRequestClose?.();
              router.push(`/search?q=${encodeURIComponent(q.trim())}`);
            }}
          >
            View all results for “{q}”
          </button>
        </div>
      ) : null}
    </div>
  );
}

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <circle cx="10.8" cy="10.8" r="6.6" fill="currentColor" fillOpacity="0.16" />
      <path d="M20 20l-4.4-4.4" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}
