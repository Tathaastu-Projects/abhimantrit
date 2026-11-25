"use client";

import { useEffect, useRef } from "react";
import { trackGoogleAdsPurchase } from "@/lib/analytics";

type Props = {
  orderNumber?: string;
};

/** Google Ads Purchase conversion — once per orderNumber per browser session. */
export function PurchaseConversion({ orderNumber }: Props) {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    const id = (orderNumber || "").trim();
    if (!id) return;

    const key = `abhimantrit-ads-purchase:${id}`;
    try {
      if (sessionStorage.getItem(key) === "1") return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* private mode / blocked storage — still fire once via ref */
    }

    fired.current = true;
    trackGoogleAdsPurchase(id);
  }, [orderNumber]);

  return null;
}
