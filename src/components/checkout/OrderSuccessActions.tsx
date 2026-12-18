"use client";

import Link from "next/link";
import { useAuthStore } from "@/lib/auth-store";

type Props = {
  orderNumber?: string;
};

export function OrderSuccessActions({ orderNumber }: Props) {
  const token = useAuthStore((s) => s.token);
  const customer = useAuthStore((s) => s.customer);
  const loggedIn = Boolean(token && customer);

  const trackHref = orderNumber
    ? `/track-order?orderNumber=${encodeURIComponent(orderNumber)}`
    : "/track-order";

  return (
    <div className="mx-auto mt-8 flex max-w-lg flex-col items-center gap-3">
      <Link href={trackHref} className="btn btn-primary w-full sm:w-auto">
        {loggedIn ? "Open order tracker" : "Track order"}
      </Link>
      {loggedIn ? (
        <p className="text-xs text-ink-soft">
          Signed in — tracker opens with your order ID (no phone needed).
        </p>
      ) : (
        <p className="text-xs text-ink-soft">
          Guests: use order number + checkout phone.{" "}
          <Link href="/account" className="font-semibold text-forest underline">
            Sign in
          </Link>{" "}
          to track by order ID only.
        </p>
      )}
      {loggedIn ? (
        <Link
          href="/account"
          className="text-sm font-semibold text-forest underline underline-offset-2"
        >
          View all orders in My account
        </Link>
      ) : null}
    </div>
  );
}
