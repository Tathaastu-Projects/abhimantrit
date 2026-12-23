"use client";

import { useEffect, useRef, useState } from "react";
import type { ProductVideo } from "@/types/product";
import { resolveBannerUrl } from "@/lib/format";
import { useNearViewport } from "@/hooks/useNearViewport";

function ChevronIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
    </svg>
  );
}

function VideoCard({ video, onOpen }: { video: ProductVideo; onOpen: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { ref: nearRef, near } = useNearViewport<HTMLButtonElement>("120px");
  const src = resolveBannerUrl(video.url);
  const poster = resolveBannerUrl(video.posterUrl);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !near) return;
    el.muted = true;
    el.play().catch(() => {});
  }, [near]);

  return (
    <button
      ref={nearRef}
      type="button"
      onClick={onOpen}
      aria-label={video.title ? `Play video: ${video.title}` : "Play video"}
      className="relative aspect-[9/16] w-[150px] shrink-0 snap-start overflow-hidden rounded-xl bg-stone-900 shadow-sm ring-1 ring-black/5 sm:w-[165px]"
    >
      {near ? (
        <video
          ref={videoRef}
          src={src}
          poster={poster || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          className="pointer-events-none h-full w-full object-cover"
        />
      ) : poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt={video.title || ""} loading="lazy" className="h-full w-full object-cover" />
      ) : null}
      {video.title ? (
        <>
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" />
          <span className="pointer-events-none absolute inset-x-2 bottom-2 line-clamp-2 text-left text-[11px] font-semibold leading-snug text-white drop-shadow">
            {video.title}
          </span>
        </>
      ) : null}
    </button>
  );
}

function VideoLightbox({
  videos,
  index,
  onClose,
  onIndex,
}: {
  videos: ProductVideo[];
  index: number;
  onClose: () => void;
  onIndex: (next: number) => void;
}) {
  const video = videos[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && index < videos.length - 1) onIndex(index + 1);
      if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [index, videos.length, onClose, onIndex]);

  if (!video) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close video"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-2xl leading-none text-white hover:bg-white/25"
      >
        ×
      </button>
      {index > 0 ? (
        <button
          type="button"
          aria-label="Previous video"
          onClick={(e) => {
            e.stopPropagation();
            onIndex(index - 1);
          }}
          className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <ChevronIcon dir="left" />
        </button>
      ) : null}
      <div className="relative aspect-[9/16] h-[min(85vh,760px)] max-w-full" onClick={(e) => e.stopPropagation()}>
        <video
          key={video.url}
          src={resolveBannerUrl(video.url)}
          poster={resolveBannerUrl(video.posterUrl) || undefined}
          autoPlay
          controls
          playsInline
          className="h-full w-full rounded-2xl bg-black object-contain"
        />
      </div>
      {index < videos.length - 1 ? (
        <button
          type="button"
          aria-label="Next video"
          onClick={(e) => {
            e.stopPropagation();
            onIndex(index + 1);
          }}
          className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <ChevronIcon dir="right" />
        </button>
      ) : null}
    </div>
  );
}

/** PDP "Watch and Shop" strip — hidden when there are no active videos. */
export function ProductVideos({
  videos,
  title,
  variant = "inline",
}: {
  videos?: ProductVideo[];
  title?: string;
  variant?: "inline" | "section";
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const list = (videos || []).filter((v) => v?.url && v.isActive !== false);
  const count = list.length;

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 8);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    if (!count) return;
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [count]);

  if (!count) return null;

  const scroll = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 200, behavior: "smooth" });
  };

  const heading = (title || "").trim() || "Watch and Shop";
  const isSection = variant === "section";

  return (
    <section className={isSection ? "mb-8" : "mt-4"}>
      <h2
        className={
          isSection
            ? "font-display text-2xl text-ink md:text-[1.7rem]"
            : "text-center font-display text-lg text-ink md:text-xl"
        }
      >
        {heading}
      </h2>
      <div className={isSection ? "relative mt-4" : "relative mt-2.5"}>
        {canLeft ? (
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Scroll videos left"
            className="absolute left-1 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white shadow hover:bg-black/70"
          >
            <ChevronIcon dir="left" />
          </button>
        ) : null}
        {canRight ? (
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Scroll videos right"
            className="absolute right-1 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white shadow hover:bg-black/70"
          >
            <ChevronIcon dir="right" />
          </button>
        ) : null}
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {list.map((video, i) => (
            <VideoCard key={video.id || video.url} video={video} onOpen={() => setOpenIndex(i)} />
          ))}
        </div>
      </div>

      {openIndex != null ? (
        <VideoLightbox
          videos={list}
          index={openIndex}
          onClose={() => setOpenIndex(null)}
          onIndex={setOpenIndex}
        />
      ) : null}
    </section>
  );
}
