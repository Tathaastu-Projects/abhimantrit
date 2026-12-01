"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Props = {
  items: string[];
  className?: string;
  trackClassName?: string;
  itemClassName?: string;
  separatorClassName?: string;
  /** Seconds for one full loop */
  durationSec?: number;
  "aria-label"?: string;
};

/**
 * Infinite horizontal ticker with no blank gap.
 * Duplicates content until one half is at least as wide as the viewport,
 * then animates exactly -50% so the loop is seamless.
 */
export function SeamlessMarquee({
  items,
  className,
  trackClassName,
  itemClassName,
  separatorClassName,
  durationSec = 40,
  "aria-label": ariaLabel,
}: Props) {
  const clean = items.map((s) => String(s || "").trim()).filter(Boolean);
  const base = clean.length ? clean : [" "];
  const viewportRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(4);

  const recompute = useCallback(() => {
    const viewport = viewportRef.current;
    const measure = measureRef.current;
    if (!viewport || !measure) return;
    const unit = measure.scrollWidth;
    const need = viewport.clientWidth;
    if (unit <= 0 || need <= 0) return;
    // One animated half must be >= viewport width (plus a little buffer)
    const next = Math.max(2, Math.ceil((need * 1.25) / unit) + 1);
    setCopies((prev) => (prev === next ? prev : next));
  }, []);

  useEffect(() => {
    recompute();
    const viewport = viewportRef.current;
    if (!viewport || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", recompute);
      return () => window.removeEventListener("resize", recompute);
    }
    const ro = new ResizeObserver(() => recompute());
    ro.observe(viewport);
    return () => ro.disconnect();
  }, [recompute, base.join("|")]);

  const half = Array.from({ length: copies }, () => base).flat();

  return (
    <div
      ref={viewportRef}
      className={cn("seamless-marquee overflow-hidden", className)}
      aria-label={ariaLabel}
    >
      {/* Hidden single sequence used only to measure base width */}
      <div
        ref={measureRef}
        className="pointer-events-none absolute -z-10 flex whitespace-nowrap opacity-0"
        aria-hidden
      >
        <MarqueeSequence
          items={base}
          itemClassName={itemClassName}
          separatorClassName={separatorClassName}
        />
      </div>

      <div
        className={cn("seamless-marquee__track flex w-max", trackClassName)}
        style={{ animationDuration: `${durationSec}s` }}
      >
        <MarqueeSequence
          items={half}
          itemClassName={itemClassName}
          separatorClassName={separatorClassName}
        />
        <MarqueeSequence
          items={half}
          itemClassName={itemClassName}
          separatorClassName={separatorClassName}
          ariaHidden
        />
      </div>
    </div>
  );
}

function MarqueeSequence({
  items,
  itemClassName,
  separatorClassName,
  ariaHidden = false,
}: {
  items: string[];
  itemClassName?: string;
  separatorClassName?: string;
  ariaHidden?: boolean;
}) {
  return (
    <div
      className="flex shrink-0 items-center whitespace-nowrap"
      aria-hidden={ariaHidden || undefined}
    >
      {items.map((phrase, index) => (
        <span key={`${ariaHidden ? "b" : "a"}-${index}`} className="inline-flex items-center">
          <span className={cn("whitespace-nowrap", itemClassName)}>{phrase}</span>
          <span className={cn("select-none", separatorClassName)} aria-hidden>
            |
          </span>
        </span>
      ))}
    </div>
  );
}
