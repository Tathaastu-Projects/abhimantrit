"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

const SORTS = [
  { value: "featured", label: "Featured (Most Relevant)" },
  { value: "best_selling", label: "Best Selling" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

const SORT_LABELS: Record<string, string> = Object.fromEntries(
  SORTS.map((item) => [item.value, item.label]),
);

export function SortSelect({ options }: { options?: { value: string; label: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams.get("sort") || "featured";
  const preferred = ["featured", "best_selling", "newest", "oldest", "price_asc", "price_desc"];
  const list = (() => {
    if (!options?.length) return SORTS;
    const byValue = new Map(options.map((o) => [o.value, o]));
    const ordered = preferred
      .map((value) => byValue.get(value))
      .filter(Boolean)
      .map((o) => ({
        value: o!.value,
        label: SORT_LABELS[o!.value] || o!.label,
      }));
    return ordered.length ? ordered : SORTS;
  })();

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-ink-soft">Sort</span>
      <select
        value={current}
        onChange={(e) => {
          const params = new URLSearchParams(searchParams.toString());
          params.set("sort", e.target.value);
          params.delete("page");
          router.push(`${pathname}?${params.toString()}`);
        }}
        className="rounded-full border border-[var(--border)] bg-white/70 px-3 py-2 outline-none"
      >
        {list.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
