"use client";

import { useMemo } from "react";
import { sanitizeRichHtml } from "@/lib/richText";
import { cn } from "@/lib/cn";

export function RichHtml({
  html,
  className,
  clampLines,
}: {
  html: string;
  className?: string;
  /** Optional Tailwind line-clamp (e.g. 3) */
  clampLines?: number;
}) {
  const safe = useMemo(() => sanitizeRichHtml(html), [html]);
  if (!safe) return null;

  return (
    <div
      className={cn(
        "rich-html",
        clampLines === 3 && "line-clamp-3",
        clampLines === 2 && "line-clamp-2",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}
