"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { titleCase } from "@/lib/format";

const HIDDEN = new Set(["page", "sort", "limit", "includeFacets"]);

const PRICE_PRESETS = [
  { label: "₹0 – ₹500", min: "0", max: "500" },
  { label: "₹500 – ₹1,000", min: "500", max: "1000" },
  { label: "₹1,000 & above", min: "1000", max: "" },
];

const LABEL_MAP: Record<string, string> = {
  intention: "Intention",
  zodiac: "Rashi",
  color: "Color",
  shape: "Shape",
  origin: "Origin",
  material: "Material",
  mukhi: "Mukhi",
  stone: "Stone",
  jewelryType: "Type",
  gender: "Gender",
  planet: "Planet",
  tags: "Tag",
  availability: "Availability",
  onSale: "Sale",
  minCarat: "Min carat",
  maxCarat: "Max carat",
  minRatti: "Min ratti",
  maxRatti: "Max ratti",
  bestSeller: "Bestseller",
  isNewArrival: "New",
  featured: "Featured",
  q: "Search",
};

type Chip = { key: string; value?: string; label: string };

/** Selected filter chips under catalog toolbar — clear individual or all. */
export function ActiveFilterTags() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const chips = useMemo(() => {
    const list: Chip[] = [];
    const minPrice = searchParams.get("minPrice") || "";
    const maxPrice = searchParams.get("maxPrice") || "";
    if (minPrice || maxPrice) {
      const preset = PRICE_PRESETS.find(
        (p) => (p.min || "0") === (minPrice || "0") && (p.max || "") === (maxPrice || ""),
      );
      list.push({
        key: "price",
        label: preset
          ? `Price: ${preset.label}`
          : `Price: ${minPrice ? `₹${minPrice}` : "0"}${maxPrice ? ` – ₹${maxPrice}` : "+"}`,
      });
    }

    searchParams.forEach((raw, key) => {
      if (HIDDEN.has(key) || key === "minPrice" || key === "maxPrice") return;
      if (key === "minCarat" || key === "maxCarat" || key === "minRatti" || key === "maxRatti") {
        if (!raw) return;
        list.push({
          key,
          value: raw,
          label: `${LABEL_MAP[key] || titleCase(key)}: ${raw}`,
        });
        return;
      }
      const values = raw.split(",").map((v) => v.trim()).filter(Boolean);
      values.forEach((value) => {
        const group = LABEL_MAP[key] || titleCase(key);
        list.push({
          key,
          value,
          label: `${group}: ${titleCase(value)}`,
        });
      });
    });

    return list;
  }, [searchParams]);

  if (!chips.length) return null;

  function removeChip(chip: Chip) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    if (chip.key === "price") {
      params.delete("minPrice");
      params.delete("maxPrice");
    } else if (chip.value == null) {
      params.delete(chip.key);
    } else {
      const current = (params.get(chip.key) || "").split(",").filter(Boolean);
      const next = current.filter((v) => v.toLowerCase() !== chip.value!.toLowerCase());
      if (next.length) params.set(chip.key, next.join(","));
      else params.delete(chip.key);
    }
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function clearAll() {
    router.push(pathname);
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
        Selected
      </span>
      {chips.map((chip) => (
        <button
          key={`${chip.key}-${chip.value || "all"}-${chip.label}`}
          type="button"
          onClick={() => removeChip(chip)}
          className="inline-flex items-center gap-1.5 rounded-full border border-forest/25 bg-forest/10 px-3 py-1 text-[12px] font-medium text-forest transition hover:bg-forest/15"
          aria-label={`Remove filter ${chip.label}`}
        >
          {chip.label}
          <span className="text-[11px] leading-none opacity-70" aria-hidden>
            ×
          </span>
        </button>
      ))}
      <button
        type="button"
        onClick={clearAll}
        className="text-[12px] font-semibold text-temple underline-offset-2 hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}
