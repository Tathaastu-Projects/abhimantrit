"use client";

import { FormEvent, useState } from "react";
import { estimateDelivery } from "@/lib/api";

export function PincodeCheck() {
  const [pincode, setPincode] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState<boolean | null>(null);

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
      setOk(true);
      setMessage(
        data.message ||
          `Delivery in ${data.daysMin}-${data.daysMax} days` +
            (data.estimatedDate ? ` · Expected by ${data.estimatedDate}` : ""),
      );
    } catch (err) {
      setOk(false);
      setMessage(err instanceof Error ? err.message : "Could not check delivery");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-[var(--border)] bg-[#faf8f5] px-3 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
        Check delivery
      </p>
      <form onSubmit={onSubmit} className="mt-1.5 flex gap-2">
        <input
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
          className="shrink-0 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
        >
          {loading ? "…" : "Check"}
        </button>
      </form>
      {message ? (
        <p className={`mt-1.5 text-[12px] ${ok ? "text-forest" : "text-sale"}`}>{message}</p>
      ) : (
        <p className="mt-1.5 text-[11px] text-ink-soft">See shipping time for your area</p>
      )}
    </div>
  );
}
