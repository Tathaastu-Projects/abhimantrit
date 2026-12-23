"use client";

export type FlyTarget = "wishlist" | "cart";

const HEART_SVG =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="#e11d48" stroke="#e11d48" stroke-width="1.6" stroke-linejoin="round"><path d="M12 20.3s-7.6-4.6-7.6-10.3A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.7c0 5.7-7.6 10.3-7.6 10.3z"/></svg>';

/** Visible header icon for `target` (header renders `data-fly-target`). */
function findTarget(target: FlyTarget): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(`[data-fly-target="${target}"]`);
  for (const node of nodes) {
    const rect = node.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return node;
  }
  return null;
}

function bump(el: HTMLElement) {
  el.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(0.95)" }, { transform: "scale(1)" }],
    { duration: 450, easing: "ease-out" },
  );
}

/**
 * Animate a small icon from `from` into the header icon, then bump the icon.
 * Falls back to just bumping when the header icon is hidden (e.g. mobile) or motion is reduced.
 */
export function flyToHeader(from: HTMLElement | null, target: FlyTarget, html: string = HEART_SVG) {
  if (typeof window === "undefined") return;
  const dest = findTarget(target);
  if (!dest) return;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!from || reduced) {
    bump(dest);
    return;
  }

  const start = from.getBoundingClientRect();
  const end = dest.getBoundingClientRect();
  const size = 26;
  const sx = start.left + start.width / 2 - size / 2;
  const sy = start.top + start.height / 2 - size / 2;
  const dx = end.left + end.width / 2 - size / 2 - sx;
  const dy = end.top + end.height / 2 - size / 2 - sy;

  const flyer = document.createElement("div");
  flyer.innerHTML = html;
  Object.assign(flyer.style, {
    position: "fixed",
    left: `${sx}px`,
    top: `${sy}px`,
    width: `${size}px`,
    height: `${size}px`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "999px",
    background: "#fff",
    boxShadow: target === "cart" ? "0 6px 18px rgba(15, 61, 46, 0.35)" : "0 6px 18px rgba(225, 29, 72, 0.35)",
    zIndex: "9999",
    pointerEvents: "none",
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(flyer);

  // Arc upward: overshoot vertically in the middle frame
  const lift = Math.min(-60, dy * 0.3);
  const anim = flyer.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 + lift}px) scale(1.25)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.45)`, opacity: 0.6 },
    ],
    { duration: 750, easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
  );
  const finish = () => {
    flyer.remove();
    bump(dest);
  };
  anim.onfinish = finish;
  anim.oncancel = finish;
}
