"use client";

import { useEffect, useRef, useState } from "react";
import { resolveBannerUrl } from "@/lib/format";

const ELEVATE_POINTS = [
  "Thoughtfully Sourced",
  "Cleansed Carefully",
  "Energised Intentionally",
  "Delivered to Unlock Your Destiny",
] as const;

export type AboutFeature = {
  id: string;
  title: string;
  description: string;
  icon?: "badge" | "ritual" | "check" | "star";
  image?: string;
  imageUrl?: string;
  videoUrl?: string;
  playbackUrl?: string;
};

export type AboutSection = {
  image?: string;
  imageUrl?: string;
  intro?: string;
  videoUrl?: string;
  playbackUrl?: string;
  features?: AboutFeature[];
};

function driveFileId(url: string) {
  const file = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (file) return file[1];
  if (!/drive\.google\.com|googleusercontent\.com/.test(url)) return "";
  const id = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return id ? id[1] : "";
}

function mediaVideo(item?: { videoUrl?: string; playbackUrl?: string } | null) {
  if (item?.playbackUrl) return resolveBannerUrl(item.playbackUrl);
  const video = item?.videoUrl || "";
  if (!video || driveFileId(video)) return "";
  return resolveBannerUrl(video);
}

function mediaImage(item?: { image?: string; imageUrl?: string } | null) {
  if (item?.image) return resolveBannerUrl(item.image);
  if (item?.imageUrl) return resolveBannerUrl(item.imageUrl);
  return "";
}

function posterUrl(item?: { image?: string; imageUrl?: string; videoUrl?: string; playbackUrl?: string } | null) {
  if (item?.image) return resolveBannerUrl(item.image);
  if (item?.imageUrl) return resolveBannerUrl(item.imageUrl);
  const video = mediaVideo(item);
  if (video && !video.includes("drive.google.com")) {
    return video.replace(/\.(mp4|webm|mov)$/i, ".jpg");
  }
  return "";
}

const FEATURES: AboutFeature[] = [
  {
    id: "lab",
    title: "Lab Certified",
    description: "Quality you can trust, backed by recognised laboratory certification.",
    icon: "badge",
  },
  {
    id: "ritual",
    title: "Siddhmantrit",
    description: "Each piece is energised through traditional Vedic rituals with care and intention.",
    icon: "ritual",
  },
  {
    id: "quality",
    title: "Authenticity & Quality",
    description: "Carefully checked to ensure authenticity, purity, and quality in every piece.",
    icon: "check",
  },
  {
    id: "guided",
    title: "Astrologically Guided",
    description: "Selected with astrological guidance for a more personal experience.",
    icon: "star",
  },
];

/** About Siddhmantrit — heading on top, compact list + smaller media below. Hover a point to swap media. */
export function AboutAbhimantrit({ about }: { about?: AboutSection | null }) {
  const source = about;

  const features = FEATURES.map((item) => {
    const custom = source?.features?.find((feature) => feature.id === item.id);
    return {
      ...item,
      title: custom?.title || item.title,
      description: custom?.description || item.description,
      image: custom?.image || "",
      imageUrl: custom?.imageUrl || "",
      videoUrl: custom?.videoUrl || "",
      playbackUrl: custom?.playbackUrl || "",
    };
  });
  const [activeId, setActiveId] = useState("");

  const baseVideo = mediaVideo(source);
  const baseImg = mediaImage(source);
  const hasMedia = Boolean(baseVideo || baseImg || features.some((f) => mediaVideo(f) || mediaImage(f)));

  return (
    <section id="about" className="about-swap w-full overflow-hidden bg-[#f7f1e8]">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10 lg:px-10">
        {/* Heading + text on top */}
        <div className="max-w-3xl" onMouseEnter={() => setActiveId("")}>
          <h2 className="font-display text-[1.55rem] font-semibold tracking-[-0.02em] text-forest md:text-[1.85rem] lg:text-[2.05rem] lg:leading-[1.2]">
            How Siddhmantrit Elevates Your Life
          </h2>
          <p className="mt-2.5 max-w-2xl text-[12px] font-medium leading-relaxed text-[#5c5752] md:text-[13.5px]">
            {ELEVATE_POINTS.join(" · ")}
          </p>
        </div>

        {/* Features + compact media */}
        <div
          className={`mt-6 grid items-start gap-6 md:mt-8 md:gap-8 ${
            hasMedia ? "md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]" : ""
          }`}
        >
          <ul
            className="divide-y divide-[#e4dcd0] border-y border-[#e4dcd0]"
            onMouseLeave={() => setActiveId("")}
          >
            {features.map((item) => {
              const selected = item.id === activeId;
              return (
                <li
                  key={item.id}
                  data-about={item.id}
                  className={`about-point flex cursor-pointer items-center gap-3 py-2.5 transition-all duration-300 md:gap-3.5 md:py-3 ${
                    selected ? "is-active" : ""
                  }`}
                  tabIndex={0}
                  onMouseEnter={() => setActiveId(item.id)}
                  onPointerEnter={() => setActiveId(item.id)}
                  onFocus={() => setActiveId(item.id)}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${
                      selected ? "bg-forest" : "bg-forest/70"
                    }`}
                    aria-hidden
                  >
                    <FeatureIcon name={item.icon} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`font-display text-[0.85rem] md:text-[0.95rem] ${
                        selected ? "font-semibold text-forest" : "font-medium text-[#5c5752]"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p
                      className={`about-point__copy overflow-hidden text-[11px] leading-snug text-[#3f3c39] transition-all duration-300 md:text-xs ${
                        selected ? "is-open" : ""
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>
                  <span className={`shrink-0 ${selected ? "text-[#3f3c39]" : "text-[#c4bfb8]"}`} aria-hidden>
                    <ChevronIcon />
                  </span>
                </li>
              );
            })}
          </ul>

          {hasMedia ? (
            <div className="about-stage relative mx-auto w-full max-w-[380px] overflow-hidden rounded-2xl bg-[#efe6d8] aspect-[4/3] md:mx-0 md:max-w-none md:aspect-[5/4] md:max-h-[280px]">
              {baseVideo ? (
                <StageMedia
                  video={baseVideo}
                  poster={posterUrl(source)}
                  base
                  playing={!activeId}
                />
              ) : baseImg ? (
                <StageImage src={baseImg} alt="About Siddhmantrit" base />
              ) : null}

              {features.map((item) => {
                const video = mediaVideo(item);
                const image = mediaImage(item);
                const isHovered = item.id === activeId;
                if (video) {
                  return (
                    <StageMedia
                      key={item.id}
                      aboutId={item.id}
                      video={video}
                      poster={image || posterUrl(item)}
                      active={isHovered}
                      playing={isHovered}
                    />
                  );
                }
                if (image) {
                  return (
                    <StageImage
                      key={item.id}
                      aboutId={item.id}
                      src={image}
                      alt={item.title}
                      active={isHovered}
                    />
                  );
                }
                return null;
              })}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function StageImage({
  src,
  alt,
  aboutId,
  base,
  active,
}: {
  src: string;
  alt?: string;
  aboutId?: string;
  base?: boolean;
  active?: boolean;
}) {
  const className = `about-stage__img${base ? " about-stage__img--base" : ""}${active ? " is-active" : ""}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt || "About Siddhmantrit"}
      data-about-image={aboutId}
      className={className}
      loading={base ? "eager" : "lazy"}
      decoding="async"
    />
  );
}

function StageMedia({
  video,
  poster,
  aboutId,
  base,
  active,
  playing,
}: {
  video: string;
  poster?: string;
  aboutId?: string;
  base?: boolean;
  active?: boolean;
  playing?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  // Only attach src when this layer should play — avoids downloading every feature video.
  const shouldLoad = Boolean(playing);

  useEffect(() => {
    const node = videoRef.current;
    if (!node || !shouldLoad) return;
    node.muted = true;
    node.defaultMuted = true;
    node.play().catch(() => {});
    return () => {
      node.pause();
    };
  }, [shouldLoad, video]);

  const className = `about-stage__img${base ? " about-stage__img--base" : ""}${active ? " is-active" : ""}`;
  return (
    <video
      ref={videoRef}
      data-about-image={aboutId}
      src={shouldLoad ? video : undefined}
      poster={poster}
      autoPlay={playing}
      loop
      muted
      playsInline
      preload="none"
      className={className}
    />
  );
}

function ChevronIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FeatureIcon({ name }: { name: AboutFeature["icon"] }) {
  if (name === "badge") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M12 3l2.2 2.4 3.1-.4 1 3 2.8 1.5-1.5 2.8.4 3.1-3 1-1.5 2.8-2.8-1.5-3.1.4-1-3-2.8-1.5 1.5-2.8-.4-3.1 3-1L12 3z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 12.2l1.7 1.7 3.5-3.6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (name === "ritual") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 3v10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M9 15c0 2.2 1.3 4 3 4s3-1.8 3-4H9z" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M12 3c1.2-1.4 2.8-1.2 3.2.2"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (name === "check") {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M8.8 12.2l2.2 2.2 4.2-4.4"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 4.5l1.6 3.6 3.9.4-2.9 2.6.9 3.8L12 13.2 8.5 14.9l.9-3.8-2.9-2.6 3.9-.4L12 4.5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
