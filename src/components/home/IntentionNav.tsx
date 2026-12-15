"use client";

import Link from "next/link";
import type { HomeIntention } from "@/types/product";
import { resolveBannerUrl } from "@/lib/format";

const FALLBACK_INTENTIONS: HomeIntention[] = [
  { id: "Peace", label: "Peace", href: "/intention/peace", color: "#7BA3A8", description: "Calm mind & balance" },
  { id: "Wealth", label: "Wealth", href: "/intention/wealth", color: "#C6A15B", description: "Abundance & growth" },
  { id: "Health", label: "Health", href: "/intention/health", color: "#6B9B7A", description: "Vitality & healing" },
  { id: "Protection", label: "Protection", href: "/intention/protection", color: "#8B5E5E", description: "Shield & strength" },
  { id: "Relationship", label: "Relationship", href: "/intention/relationship", color: "#C97B84", description: "Harmony & love" },
  { id: "Success", label: "Success", href: "/intention/success", color: "#4F6F8F", description: "Clarity & progress" },
  { id: "Spirituality", label: "Spirituality", href: "/intention/spirituality", color: "#6E5A8A", description: "Devotion & depth" },
];

const DESCRIPTIONS: Record<string, string> = {
  peace: "Calm mind & balance",
  wealth: "Abundance & growth",
  health: "Vitality & healing",
  protection: "Shield & strength",
  relationship: "Harmony & love",
  success: "Clarity & progress",
  spirituality: "Devotion & depth",
};

export function IntentionNav({ intentions }: { intentions?: HomeIntention[] }) {
  const items =
    intentions?.length
      ? intentions.map((item) => ({
          ...item,
          description:
            item.description ||
            DESCRIPTIONS[String(item.id || "").toLowerCase()] ||
            DESCRIPTIONS[String(item.label || "").toLowerCase()] ||
            "",
        }))
      : FALLBACK_INTENTIONS;

  return (
    <section id="intentions" className="w-full bg-[#fbf8f4] pt-4 pb-3 md:pt-5 md:pb-4">
      <div className="px-5 md:px-8 xl:px-10">
        <h2 className="font-display text-[1.7rem] font-semibold tracking-[-0.02em] text-[#1c1c1c] md:text-[2rem]">
          Shop By Intention
        </h2>
      </div>

      <div className="mt-3 grid w-full grid-cols-2 gap-3 px-5 sm:grid-cols-3 md:mt-4 md:grid-cols-4 md:gap-4 md:px-8 lg:grid-cols-7 xl:px-10">
        {items.map((intention) => (
          <IntentionCard key={intention.id} intention={intention} />
        ))}
      </div>
    </section>
  );
}

function IntentionCard({ intention }: { intention: HomeIntention & { description?: string } }) {
  const href = intention.href || `/intention/${String(intention.id).toLowerCase()}`;
  const color = intention.color || "#2F4F3E";
  const iconUrl = resolveBannerUrl(intention.image || "");
  const label = intention.label || intention.id;
  const description = intention.description || "";

  return (
    <Link
      href={href}
      className="group flex w-full flex-col items-center gap-2.5 rounded-2xl border border-black/[0.06] bg-white px-3 py-4 text-center shadow-[0_8px_24px_rgba(28,28,28,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(28,28,28,0.08)]"
    >
      <span
        className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full ring-2 ring-black/[0.04] transition"
        style={{ backgroundColor: `${color}22` }}
      >
        {iconUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={iconUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="font-display text-lg font-semibold" style={{ color }}>
            {String(label).slice(0, 1)}
          </span>
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-display text-[0.95rem] font-semibold text-[#1c1c1c]">
          {label}
        </span>
        {description ? (
          <span className="mt-0.5 block truncate text-[11px] text-[#8a8580]">{description}</span>
        ) : null}
      </span>
    </Link>
  );
}
