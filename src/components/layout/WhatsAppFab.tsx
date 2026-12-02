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
        "whatsapp-fab fixed right-4 z-[70] flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_rgba(37,211,102,0.45)] transition hover:scale-105 hover:bg-[#1ebe57] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] sm:right-6 sm:h-14 sm:w-14",
        onProductPage ? "bottom-[4.1rem] sm:bottom-[4.4rem]" : "bottom-5 sm:bottom-6",
      )}
    >
      <svg viewBox="0 0 32 32" className="h-7 w-7 sm:h-8 sm:w-8" fill="currentColor" aria-hidden>
        <path d="M19.11 17.45c-.28-.14-1.64-.81-1.9-.9-.25-.1-.44-.14-.62.14-.18.27-.71.9-.87 1.08-.16.18-.32.2-.6.07-.28-.14-1.17-.43-2.23-1.37-.82-.73-1.38-1.64-1.54-1.91-.16-.27-.02-.42.12-.55.13-.13.28-.34.42-.51.14-.17.18-.29.28-.48.09-.18.05-.35-.02-.49-.07-.14-.62-1.49-.85-2.04-.22-.53-.45-.46-.62-.47h-.53c-.18 0-.48.07-.73.35-.25.27-.96.94-.96 2.28s.98 2.65 1.12 2.83c.14.18 1.93 2.95 4.67 4.14.65.28 1.16.45 1.56.57.65.2 1.25.17 1.72.1.53-.08 1.64-.67 1.87-1.32.23-.65.23-1.2.16-1.32-.07-.11-.25-.18-.53-.32z" />
        <path d="M16.04 3C9.41 3 4 8.37 4 14.95c0 2.11.55 4.17 1.6 5.98L4 29l8.27-2.16a12.1 12.1 0 0 0 3.77.6h.01c6.63 0 12.04-5.37 12.04-11.95C28.09 8.37 22.67 3 16.04 3zm0 21.8h-.01a10 10 0 0 1-5.1-1.4l-.37-.22-4.91 1.28 1.31-4.78-.24-.39a9.9 9.9 0 0 1-1.52-5.34c0-5.47 4.49-9.92 10.02-9.92 5.53 0 10.02 4.45 10.02 9.92 0 5.47-4.49 9.92-10.02 9.92z" />
      </svg>
    </a>
  );
}
