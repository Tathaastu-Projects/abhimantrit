"use client";

import { useState } from "react";
import { RichHtml } from "@/components/product/RichHtml";
import { cn } from "@/lib/cn";
import { stripHtml } from "@/lib/richText";
import type { ProductContentSections } from "@/types/product";

const SECTION_ORDER: { key: keyof ProductContentSections; label: string }[] = [
  { key: "shopByRashi", label: "Shop by Rashi" },
  { key: "keyBenefits", label: "Key Benefits" },
  { key: "howToWear", label: "How to Wear" },
  { key: "bestDayToWear", label: "Best Day to Wear" },
  { key: "productSpecification", label: "Product Specification" },
  { key: "careInstructions", label: "Care Instructions" },
  { key: "packaging", label: "Packaging" },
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
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest">Details</p>
      <h2 className="mt-0.5 font-display text-xl text-ink md:text-2xl">Know your piece</h2>
      <div className="mt-3 divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-white">
        {story ? (
          <AccordionRow title="About this piece" defaultOpen>
            <RichHtml html={story} className="text-[13px] leading-relaxed text-ink-soft md:text-[14px]" />
          </AccordionRow>
        ) : null}
        {items.map((item) => (
          <AccordionRow key={item.key} title={item.label}>
            <RichHtml html={item.html} className="text-[13px] leading-relaxed text-ink-soft md:text-[14px]" />
          </AccordionRow>
        ))}
      </div>
    </section>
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
