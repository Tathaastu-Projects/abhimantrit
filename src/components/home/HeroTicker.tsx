"use client";

import { SeamlessMarquee } from "@/components/ui/SeamlessMarquee";

const DEFAULT_PHRASES = [
  "💎 Energised Crystals by Dr. Priyanka Singh",
  "✅ X-Ray & Lab-Certified",
  "100% Natural & Authentic",
  "Energised Through Vedic Rituals",
  "📦 Free-Insured Worldwide Shipping",
  "Ships in 48 Hours",
  "Astrology-Guided",
  "Vedic Prana Pratishtha",
];

/** Dark green auto-scroll strip under the hero (Admin → Home Page → Hero ticker). */
export function HeroTicker({ phrases }: { phrases?: string[] }) {
  const items =
    phrases && phrases.length
      ? phrases.map((s) => String(s || "").trim()).filter(Boolean)
      : DEFAULT_PHRASES;

  return (
    <section className="hero-ticker py-3" aria-label="Siddhmantrit highlights">
      <SeamlessMarquee
        items={items}
        durationSec={85}
        itemClassName="px-4 text-base font-medium tracking-[0.04em] text-white"
        separatorClassName="text-white/45"
      />
    </section>
  );
}
