"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { estimateDelivery } from "@/lib/api";

/**
 * Delivery check — hidden by default. A highlighted link opens the pincode form
 * in a small popover; the result is summarised on the link line afterwards.
 */
export function PincodeCheck() {
  const [open, setOpen] = useState(false);
  const [pincode, setPincode] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState<boolean | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const code = pincode.replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) {
      setOk(false);
      setMessage("Enter a valid 6-digit pincode");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const data = await estimateDelivery(code);
      const serviceable = data.serviceable !== false;
      setOk(serviceable);
      setMessage(
        data.message ||
          (serviceable
            ? `Delivery in ${data.daysMin}-${data.daysMax} days` +
              (data.estimatedDate ? ` · Expected by ${data.estimatedDate}` : "")
            : "Delivery is not available for this pincode"),
      );
    } catch (err) {
      setOk(false);
      setMessage(err instanceof Error ? err.message : "Could not check delivery");
    } finally {
      setLoading(false);
    }
  }

  const checkedCode = ok ? pincode : "";

  return (
    <div ref={wrapRef} className="relative mt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#007185] transition hover:text-[#c7511f] hover:underline"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
        </svg>
        {ok && checkedCode ? `Delivering to ${checkedCode} · Change` : "Check delivery availability"}
      </button>

      {ok && message && !open ? (
        <p className="mt-1 text-[12px] font-medium text-[#067d62]">{message}</p>
      ) : null}

      {open ? (
        <div className="absolute left-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-[var(--border)] bg-white p-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.14)]">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Check delivery</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="flex h-6 w-6 items-center justify-center rounded-full text-ink-soft transition hover:bg-black/5"
            >
              ×
            </button>
          </div>
          <form onSubmit={onSubmit} className="mt-2 flex gap-2">
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="Enter pincode"
              className="w-full rounded-full border border-[var(--border)] bg-white px-3 py-2 text-sm outline-none focus:border-forest/40 focus:ring-2 focus:ring-forest/10"
              aria-label="Pincode"
            />
            <button
              type="submit"
              disabled={loading}
              className="shrink-0 rounded-full bg-[#ffd814] px-4 py-2 text-xs font-semibold text-[#0f1111] transition hover:bg-[#f7ca00] disabled:opacity-60"
            >
              {loading ? "…" : "Check"}
            </button>
          </form>
          {message ? (
            <p className={`mt-2 text-[12px] font-medium ${ok ? "text-[#067d62]" : "text-sale"}`}>
              {message}
            </p>
          ) : (
            <p className="mt-2 text-[11px] text-ink-soft">See shipping time for your area</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
