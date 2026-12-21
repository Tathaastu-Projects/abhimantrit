"use client";

import { useEffect, useRef } from "react";
import { catalogContentId, trackMetaViewContent } from "@/lib/analytics";

type Props = {
  productId: string;
  sku?: string;
  slug?: string;
  title: string;
  value?: number;
  variantSku?: string;
};

/** Meta ViewContent — required so catalog ads can match product-page visits. */
export function ProductViewTracker({
  productId,
  sku,
  slug,
  title,
  value,
  variantSku,
}: Props) {
  const fired = useRef("");

  useEffect(() => {
    const contentId = catalogContentId({
      sku: variantSku || sku,
      slug,
      productId,
    });
    if (!contentId || fired.current === contentId) return;
    fired.current = contentId;
    trackMetaViewContent({
      content_ids: [contentId],
      content_name: title,
      value,
      currency: "INR",
      items: [{ item_id: contentId, item_name: title, price: value, quantity: 1 }],
    });
  }, [productId, sku, slug, title, value, variantSku]);

  return null;
}
