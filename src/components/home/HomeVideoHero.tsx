"use client";

import { useEffect, useRef, useState } from "react";
import { resolveBannerUrl } from "@/lib/format";

export type HomeVideoHeroData = {
  enabled?: boolean;
  videoUrl?: string;
  posterUrl?: string;
  headline?: string;
  subheadline?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

type Props = {
  hero?: HomeVideoHeroData | null;
  logoSrc?: string;
  brandName?: string;
};

const HERO_TITLE = "Energised Crystals & Rudraksha by Dr. Priyanka Singh";
const HERO_SUBTITLE = "Energised With Vedic Rituals, Bringing Meaning To Life";

/**
 * Full-viewport looping background video with a centered title + subtitle.
 * Instant paint from poster image; video fades in when enough data is ready.
 */
export function HomeVideoHero({
  hero,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const videoUrl = resolveBannerUrl(hero?.videoUrl || "");
  const posterUrl = resolveBannerUrl(hero?.posterUrl || "");
  const enabled = hero?.enabled !== false;

  useEffect(() => {
    if (!enabled || !videoUrl) return;
    document.documentElement.setAttribute("data-home-video-hero", "1");
    window.dispatchEvent(new Event("abhi:home-video-hero"));
    return () => {
      document.documentElement.removeAttribute("data-home-video-hero");
      window.dispatchEvent(new Event("abhi:home-video-hero"));
    };
  }, [enabled, videoUrl]);

  // Paint poster first, then kick off video on the next frame / idle — feels instant
  useEffect(() => {
    if (!enabled || !videoUrl) return;
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const start = () => setShouldLoadVideo(true);

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === "function") {
      idleId = w.requestIdleCallback(start, { timeout: 280 });
    } else {
      timeoutId = setTimeout(start, 80);
    }
    return () => {
      if (idleId != null && typeof w.cancelIdleCallback === "function") {
        w.cancelIdleCallback(idleId);
      }
      if (timeoutId != null) clearTimeout(timeoutId);
    };
  }, [enabled, videoUrl]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoUrl || !shouldLoadVideo) return;

    el.muted = true;
    el.defaultMuted = true;
    el.volume = 0;
    el.setAttribute("muted", "");

    const markReady = () => setVideoReady(true);
    const play = () => {
      el.muted = true;
      el.play()
        .then(markReady)
        .catch(() => {
          /* autoplay may be blocked until interaction */
        });
    };

    const onCanPlay = () => {
      markReady();
      play();
    };

    // Source is set via src attribute; ensure load starts immediately
    try {
      el.load();
    } catch {
      /* ignore */
    }
    play();

    el.addEventListener("loadeddata", markReady);
    el.addEventListener("canplay", onCanPlay);
    el.addEventListener("playing", markReady);

    const onVisibility = () => {
      if (document.hidden) el.pause();
      else play();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      el.removeEventListener("loadeddata", markReady);
      el.removeEventListener("canplay", onCanPlay);
      el.removeEventListener("playing", markReady);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [videoUrl, shouldLoadVideo]);

  if (!enabled || !videoUrl) return null;

  const scrollNext = () => {
    const hero = document.getElementById("home-video-hero");
    const scope =
      hero?.closest("#home-keepalive") ||
      hero?.parentElement ||
      document;
    const next =
      (scope instanceof Element
        ? scope.querySelector("#home-after-video")
        : null) || document.getElementById("home-after-video");
    if (next) {
      const header = document.querySelector("header");
      const offset = Math.ceil(header?.getBoundingClientRect().height || 72);
      const top = next.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      return;
    }
    window.scrollBy({ top: window.innerHeight * 0.85, behavior: "smooth" });
  };

  return (
    <section
      id="home-video-hero"
      className="home-video-hero relative isolate flex h-[calc(100svh-var(--site-header-offset,6.75rem))] min-h-[calc(100svh-var(--site-header-offset,6.75rem))] w-full items-center justify-center overflow-hidden"
      style={{
        background:
          "radial-gradient(120% 80% at 50% 20%, #5c4030 0%, #2a1f18 45%, #1a1510 100%)",
      }}
      aria-label="Welcome"
    >
      {/* High-priority poster — LCP / first paint (do not wait for MP4) */}
      {posterUrl ? (
        <>
          <link rel="preload" as="image" href={posterUrl} fetchPriority="high" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={posterUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            fetchPriority="high"
            decoding="sync"
            loading="eager"
            aria-hidden
          />
        </>
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(145deg, #6b4a32 0%, #3d2a1f 40%, #241810 100%)",
          }}
          aria-hidden
        />
      )}

      {shouldLoadVideo ? (
        <video
          ref={videoRef}
          className={`home-bg-video absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            videoReady ? "opacity-100" : "opacity-0"
          }`}
          src={videoUrl}
          poster={posterUrl || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden
        />
      ) : null}

      {/* Soft top shade so transparent header icons stay readable */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[linear-gradient(180deg,rgba(12,10,8,0.35)_0%,rgba(12,10,8,0)_100%)]"
        aria-hidden
      />

      {/* Soft dark wash behind the text so it stays readable on any frame */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(12,10,8,0.45)_0%,rgba(12,10,8,0.15)_60%,rgba(12,10,8,0)_100%)]"
        aria-hidden
      />

      <div className="pointer-events-none relative z-10 mx-auto flex max-w-4xl flex-col items-center px-5 text-center text-white">
        <h1 className="font-display text-[1.75rem] font-semibold leading-tight tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.55)] sm:text-4xl md:text-5xl lg:text-[3.4rem]">
          {HERO_TITLE}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/95 [text-shadow:0_1px_10px_rgba(0,0,0,0.6)] sm:text-base md:mt-4 md:text-lg lg:text-xl">
          {HERO_SUBTITLE}
        </p>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-7 z-10 flex justify-center">
        <button
          type="button"
          onClick={scrollNext}
          className="home-video-hero__scroll pointer-events-auto flex flex-col items-center gap-1 text-white/90"
          aria-label="Scroll down"
        >
          <span className="text-center text-[11px] font-medium uppercase tracking-[0.22em]">
            Scroll down
          </span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M6.5 9.5 12 15l5.5-5.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </section>
  );
}
