"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Always open a new page at the very top.
 *
 * Next.js scrolls to the page's first element on navigation. Because the site header is
 * sticky (~98px tall), that left every new page (e.g. PDP) scrolled by the header height,
 * hiding the title / price / Buy buttons until the user scrolled. Back/forward navigation
 * keeps the browser's own scroll restoration.
 */
export function ScrollToTopOnNavigate() {
  const pathname = usePathname();
  const isFirst = useRef(true);
  const viaHistory = useRef(false);

  useEffect(() => {
    const onPop = () => {
      viaHistory.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    if (viaHistory.current) {
      viaHistory.current = false;
      return;
    }
    if (window.location.hash) return;

    const html = document.documentElement;
    const toTop = () => {
      if (window.scrollY === 0) return;
      const prev = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      window.scrollTo(0, 0);
      html.style.scrollBehavior = prev;
    };

    // Next.js may apply its own scroll a moment later (streamed page content), so re-assert
    // the top for a short window — unless the visitor starts scrolling themselves.
    let userScrolled = false;
    const stop = () => {
      userScrolled = true;
    };
    const events = ["wheel", "touchstart", "keydown", "mousedown"] as const;
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }));

    toTop();
    const timers = [30, 80, 150, 250, 400, 600, 1000].map((ms) =>
      window.setTimeout(() => {
        if (!userScrolled) toTop();
      }, ms),
    );

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      events.forEach((e) => window.removeEventListener(e, stop));
    };
  }, [pathname]);

  return null;
}
