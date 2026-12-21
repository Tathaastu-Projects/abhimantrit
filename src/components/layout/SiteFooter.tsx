"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { subscribeNewsletter } from "@/lib/api";
import { BUSINESS, copyrightLine, supportEmail, supportPhone } from "@/lib/business";

type Props = {
  support?: { email?: string; phone?: string };
};

export function SiteFooter({ support }: Props) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle");
  const [message, setMessage] = useState("");
  /** Avoid LastPass/1Password injecting nodes before hydrate (mismatched DOM). */
  const [formReady, setFormReady] = useState(false);
  const contactEmail = supportEmail(support?.email);
  const contactPhone = supportPhone(support?.phone);

  useEffect(() => setFormReady(true), []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await subscribeNewsletter(email);
      setStatus("ok");
      setMessage("You’re on the list. Blessings ahead.");
      setEmail("");
    } catch (err) {
      setStatus("err");
      setMessage(err instanceof Error ? err.message : "Could not subscribe");
    }
  }

  return (
    <footer className="mt-0 bg-forest text-white">
      <div className="container-pad grid gap-5 py-5 md:grid-cols-[1.2fr_1fr_1fr_1fr] md:gap-6 md:py-6">
        <div>
          <p className="font-display text-xl leading-tight md:text-2xl">{BUSINESS.displayName}</p>
          <p className="mt-1.5 max-w-sm text-[12px] leading-snug text-white/75 md:text-[13px]">
            Sacred objects chosen with care — Rudraksha, gemstones, crystals and yantras for a
            calmer, clearer path. By {BUSINESS.founder}.
          </p>
          <p className="mt-1.5 max-w-sm text-[11px] leading-snug text-white/55">
            {BUSINESS.companyAbout}
          </p>
          {formReady ? (
            <form
              onSubmit={onSubmit}
              className="mt-3 flex max-w-sm gap-1.5"
              autoComplete="off"
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
            >
              <input
                type="email"
                name="newsletter-email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email for blessings & drops"
                autoComplete="off"
                data-lpignore="true"
                data-1p-ignore="true"
                data-bwignore="true"
                data-form-type="other"
                className="w-full rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs outline-none placeholder:text-white/45 focus:border-brass-soft"
              />
              <button
                type="submit"
                className="shrink-0 rounded-md bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-forest"
              >
                Join
              </button>
            </form>
          ) : (
            <div className="mt-3 h-8 max-w-sm" aria-hidden />
          )}
          {status !== "idle" ? (
            <p className={`mt-1.5 text-[11px] ${status === "ok" ? "text-brass-soft" : "text-red-300"}`}>
              {message}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2.5" aria-label="Social media">
            {BUSINESS.social.instagram ? (
              <a
                href={BUSINESS.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:bg-white/15"
              >
                <InstagramIcon />
              </a>
            ) : null}
            {BUSINESS.social.facebook ? (
              <a
                href={BUSINESS.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:bg-white/15"
              >
                <FacebookIcon />
              </a>
            ) : null}
            {BUSINESS.social.youtube ? (
              <a
                href={BUSINESS.social.youtube}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition hover:bg-white/15"
              >
                <YouTubeIcon />
              </a>
            ) : null}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brass-soft">Shop</p>
          <ul className="mt-2 space-y-1 text-[12px] leading-snug text-white/80 md:text-[13px]">
            <li>
              <Link href="/crystal-bracelets">Crystal Bracelets</Link>
            </li>
            <li>
              <Link href="/rudraksha">Rudraksha</Link>
            </li>
            <li>
              <Link href="/crystal-anklets">Crystal Anklets</Link>
            </li>
            <li>
              <Link href="/tumbles">Tumbles</Link>
            </li>
            <li>
              <Link href="/crystal-trees">Crystal Trees</Link>
            </li>
            <li>
              <Link href="/pyramids">Pyramids</Link>
            </li>
            <li>
              <Link href="/mala">Mala</Link>
            </li>
            <li>
              <Link href="/photo-frames">Photo Frames</Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brass-soft">Policies</p>
          <ul className="mt-2 space-y-1 text-[12px] leading-snug text-white/80 md:text-[13px]">
            <li>
              <Link href="/policies/terms">Terms &amp; Conditions</Link>
            </li>
            <li>
              <Link href="/policies/privacy">Privacy Policy</Link>
            </li>
            <li>
              <Link href="/policies/refund">Refund &amp; Cancellation</Link>
            </li>
            <li>
              <Link href="/policies/shipping">Shipping &amp; Delivery</Link>
            </li>
            <li>
              <Link href="/track-order">Track Order</Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brass-soft">Company</p>
          <ul className="mt-2 space-y-1 text-[12px] leading-snug text-white/80 md:text-[13px]">
            <li>
              <Link href="/about">About Us</Link>
            </li>
            <li>
              <Link href="/blog">Blog</Link>
            </li>
            <li>
              <Link href="/contact">Contact Us</Link>
            </li>
            <li>
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            </li>
            {contactPhone ? (
              <li>
                <a href={`tel:${contactPhone.replace(/\s/g, "")}`}>{contactPhone}</a>
              </li>
            ) : null}
            {BUSINESS.addressLines.map((line) => (
              <li key={line} className="text-white/55">
                {line}
              </li>
            ))}
            <li className="text-white/55">COD up to ₹1,500 · Lab certified</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-2.5 text-center text-[10px] text-white/45 md:text-[11px]">
        {copyrightLine()}
      </div>
    </footer>
  );
}

function InstagramIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h3l1-3h-4v-2c0-.6.4-1 1-1z" />
    </svg>
  );
}

function YouTubeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M23 12.2s0-3.1-.4-4.5c-.2-.8-.9-1.5-1.7-1.7C19.5 5.6 12 5.6 12 5.6s-7.5 0-8.9.4c-.8.2-1.5.9-1.7 1.7C1 9.1 1 12.2 1 12.2s0 3.1.4 4.5c.2.8.9 1.5 1.7 1.7 1.4.4 8.9.4 8.9.4s7.5 0 8.9-.4c.8-.2 1.5-.9 1.7-1.7.4-1.4.4-4.5.4-4.5zM9.8 15.5v-6.6l6.3 3.3-6.3 3.3z" />
    </svg>
  );
}
