"use client";

import { useEffect, useRef, useState } from "react";
import { RichHtml } from "@/components/product/RichHtml";
import { cn } from "@/lib/cn";
import { stripHtml } from "@/lib/richText";
import type { ProductContentSections } from "@/types/product";

const SECTION_ORDER: { key: keyof ProductContentSections; label: string }[] = [
  { key: "shopByRashi", label: "Shop by Rashi" },
  { key: "keyBenefits", label: "Key Benefits" },
  { key: "whyToWear", label: "Why to Wear?" },
  { key: "howToWear", label: "How to Wear?" },
  { key: "dharanVidhi", label: "Dharan Karne ki Vidhi" },
  { key: "whyToUse", label: "Why to use?" },
  { key: "howToUse", label: "How to use?" },
  { key: "sthapitVidhi", label: "Sthapit Karne Ki Vidhi" },
  { key: "bestDayToWear", label: "Best Day to Wear" },
  { key: "productSpecification", label: "Product Specification" },
  { key: "careInstructions", label: "Care Instructions" },
  { key: "packaging", label: "Packaging" },
  { key: "shippingReturnPolicy", label: "Shipping & Return Policy" },
  { key: "returnExchange", label: "Return & Exchange" },
];

type Props = {
  sections?: ProductContentSections | null;
  storyHtml?: string;
};

export function ProductInfoAccordion({ sections, storyHtml }: Props) {
  const items = SECTION_ORDER.map((row) => ({
    ...row,
    html: String(sections?.[row.key] || "").trim(),
  })).filter((row) => row.html && stripHtml(row.html));

  const story = storyHtml && stripHtml(storyHtml) ? storyHtml : "";
  if (!items.length && !story) return null;

  return (
    <section className="mt-4 border-t border-[var(--border)] pt-3">
      <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-white">
        {story ? <AboutStory html={story} /> : null}
        {items.map((item) => (
          <AccordionRow key={item.key} title={item.label}>
            <RichHtml html={item.html} className="text-[13px] leading-relaxed text-ink-soft md:text-[14px]" />
          </AccordionRow>
        ))}
      </div>
    </section>
  );
}

/** "About this piece" — 3 lines by default, See more / See less toggle. */
function AboutStory({ html }: { html: string }) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = wrapRef.current?.firstElementChild as HTMLElement | null;
    if (!el) return;
    const measure = () => {
      // Only measurable while clamped; keep the toggle once expanded.
      if (!expanded) setOverflows(el.scrollHeight - el.clientHeight > 1);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [html, expanded]);

  const showToggle = overflows || expanded;

  return (
    <div className="px-3.5 py-3">
      <h3 className="text-sm font-semibold text-ink">About this piece</h3>
      <div ref={wrapRef} className="mt-2">
        <RichHtml
          html={html}
          clampLines={expanded ? undefined : 3}
          className="text-[13px] leading-relaxed text-ink-soft md:text-[14px]"
        />
      </div>
      {showToggle ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-1.5 text-[13px] font-semibold text-forest underline-offset-2 hover:underline"
        >
          {expanded ? "See less" : "See more"}
        </button>
      ) : null}
    </div>
  );
}

function AccordionRow({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="text-sm font-semibold text-ink">{title}</span>
        <span className={cn("text-ink-soft transition", open && "rotate-180")} aria-hidden>
          ▾
        </span>
      </button>
      {open ? <div className="px-3.5 pb-3.5">{children}</div> : null}
    </div>
  );
}
