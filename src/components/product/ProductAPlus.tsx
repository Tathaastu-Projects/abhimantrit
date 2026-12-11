"use client";

import { RichHtml } from "@/components/product/RichHtml";
import { resolveImageUrl } from "@/lib/format";
import { stripHtml } from "@/lib/richText";
import { cn } from "@/lib/cn";
import type { APlusModule } from "@/types/product";

type Props = {
  modules?: APlusModule[] | null;
  productTitle?: string;
};

export function ProductAPlus({ modules, productTitle }: Props) {
  const list = (modules || []).filter(Boolean);
  if (!list.length) return null;

  return (
    <section
      className="w-full border-t border-[var(--border)] bg-[#faf8f5]"
      aria-label={`${productTitle || "Product"} A+ content`}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-0 py-6 sm:gap-10 sm:px-4 sm:py-8 md:px-5 lg:px-6">
        {list.map((mod) => (
          <ModuleBlock key={mod.id} module={mod} />
        ))}
      </div>
    </section>
  );
}

function ModuleBlock({ module }: { module: APlusModule }) {
  if (module.type === "banner") return <BannerModule module={module} />;
  if (module.type === "imageText") return <ImageTextModule module={module} />;
  if (module.type === "features") return <FeaturesModule module={module} />;
  if (module.type === "benefitGrid") return <BenefitGridModule module={module} />;
  return null;
}

function BannerModule({ module }: { module: APlusModule }) {
  const src = module.imageUrl ? resolveImageUrl(module.imageUrl) : "";
  if (!src && !module.title && !module.subtitle) return null;

  return (
    <div className="relative overflow-hidden sm:rounded-2xl">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={module.imageAlt || module.title || ""}
          className="aspect-[16/7] w-full object-cover sm:aspect-[21/8]"
          loading="lazy"
        />
      ) : (
        <div className="aspect-[16/7] w-full bg-[#e8e2d8] sm:aspect-[21/8]" />
      )}
      {(module.title || module.subtitle) && (
        <div className="absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-t from-black/55 via-black/10 to-transparent px-4 pb-6 text-center sm:pb-8">
          {module.title ? (
            <h2 className="font-display text-2xl text-white drop-shadow md:text-3xl">
              {module.title}
            </h2>
          ) : null}
          {module.subtitle ? (
            <p className="mt-1 max-w-xl text-sm text-white/90 md:text-base">{module.subtitle}</p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function ImageTextModule({ module }: { module: APlusModule }) {
  const src = module.imageUrl ? resolveImageUrl(module.imageUrl) : "";
  const body = module.body && stripHtml(module.body) ? module.body : "";
  if (!src && !module.title && !body) return null;
  const imageRight = module.imagePosition === "right";

  return (
    <div
      className={cn(
        "grid items-center gap-5 px-3 sm:px-0 md:grid-cols-2 md:gap-8",
        imageRight && "md:[&>*:first-child]:order-2",
      )}
    >
      <div className="overflow-hidden rounded-2xl bg-[#efeae2]">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={module.imageAlt || module.title || ""}
            className="aspect-[4/5] w-full object-cover sm:aspect-square"
            loading="lazy"
          />
        ) : (
          <div className="aspect-square w-full" />
        )}
      </div>
      <div className="min-w-0 px-1 sm:px-2">
        {module.title ? (
          <h2 className="font-display text-2xl text-ink md:text-3xl">{module.title}</h2>
        ) : null}
        {body ? (
          <RichHtml
            html={body}
            className={cn(
              "text-[14px] leading-relaxed text-ink-soft md:text-[15px]",
              module.title && "mt-3",
            )}
          />
        ) : null}
      </div>
    </div>
  );
}

function FeaturesModule({ module }: { module: APlusModule }) {
  const items = (module.items || []).filter(
    (item) => item.imageUrl || item.title || (item.body && stripHtml(item.body)),
  );
  if (!items.length && !module.title) return null;

  return (
    <div className="px-3 sm:px-0">
      {module.title ? (
        <h2 className="mb-4 text-center font-display text-2xl text-ink md:mb-6 md:text-3xl">
          {module.title}
        </h2>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-3 sm:gap-5">
        {items.slice(0, 3).map((item, i) => (
          <div key={`${module.id}-f-${i}`} className="text-center">
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolveImageUrl(item.imageUrl)}
                alt={item.title || ""}
                className="mx-auto aspect-square w-full max-w-[220px] rounded-2xl object-cover"
                loading="lazy"
              />
            ) : null}
            {item.title ? (
              <h3 className="mt-3 text-sm font-semibold text-ink md:text-base">{item.title}</h3>
            ) : null}
            {item.body ? (
              <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{item.body}</p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function BenefitGridModule({ module }: { module: APlusModule }) {
  const items = (module.items || []).filter(
    (item) => item.imageUrl || item.title || item.body,
  );
  if (!items.length && !module.title) return null;

  return (
    <div className="px-3 sm:px-0">
      {module.title ? (
        <h2 className="mb-4 text-center font-display text-2xl text-ink md:mb-6 md:text-3xl">
          {module.title}
        </h2>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.slice(0, 4).map((item, i) => (
          <div
            key={`${module.id}-b-${i}`}
            className="overflow-hidden rounded-2xl border border-[var(--border)] bg-white"
          >
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolveImageUrl(item.imageUrl)}
                alt={item.title || ""}
                className="aspect-[5/4] w-full object-cover"
                loading="lazy"
              />
            ) : null}
            <div className="px-3 py-3">
              {item.title ? (
                <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
              ) : null}
              {item.body ? (
                <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">{item.body}</p>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
