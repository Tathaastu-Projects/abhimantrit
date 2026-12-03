"use client";

import { usePathname } from "next/navigation";
import { BUSINESS } from "@/lib/business";
import { cn } from "@/lib/cn";

function whatsappHref() {
  const digits = String(BUSINESS.whatsapp || BUSINESS.phone || "").replace(/\D/g, "");
  const text = encodeURIComponent("Hi Abhimantrit, I need help choosing a product.");
  return digits ? `https://wa.me/${digits}?text=${text}` : "https://wa.me/";
}

/** Floating WhatsApp chat button — shown on all pages. */
export function WhatsAppFab() {
  const pathname = usePathname();
  // PDP has a sticky Add to Cart bar at the bottom — lift the icon above it so Buy Now stays visible.
  const onProductPage = Boolean(pathname?.startsWith("/product/"));

  return (
    <a
      href={whatsappHref()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className={cn(
        "whatsapp-fab fixed right-4 z-[70] flex h-12 w-12 items-center justify-center overflow-hidden rounded-full shadow-[0_8px_18px_rgba(196,146,15,0.35)] transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c4920f] sm:right-6 sm:h-14 sm:w-14",
        onProductPage ? "bottom-[4.1rem] sm:bottom-[4.4rem]" : "bottom-5 sm:bottom-6",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/fab-lotus.png" alt="" className="h-full w-full object-cover" />
    </a>
  );
}
