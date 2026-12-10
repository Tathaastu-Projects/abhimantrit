import Link from "next/link";
import type { CategoryTile } from "@/types/product";
import { resolveBannerUrl } from "@/lib/format";
import { shopCategoryHref } from "@/lib/categoryRoutes";

function TileLabel({ label, compact = false }: { label: string; compact?: boolean }) {
  return (
    <span className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] flex justify-center bg-gradient-to-t from-black/40 via-black/10 to-transparent px-2 pb-2.5 pt-8 md:px-3 md:pb-4 md:pt-12">
      <span
        className={
          compact
            ? "max-w-full rounded-full bg-white/95 px-2.5 py-1 text-center text-[10px] font-bold uppercase leading-tight tracking-[0.08em] text-forest shadow-sm"
            : "rounded-full bg-white/95 px-3.5 py-1.5 text-center text-xs font-bold uppercase tracking-[0.12em] text-forest shadow-sm sm:text-sm md:px-4 md:py-2 md:text-[15px]"
        }
      >
        {label}
      </span>
    </span>
  );
}

function Tile({ tile }: { tile: CategoryTile }) {
  const src = resolveBannerUrl(tile.image);
  const href = shopCategoryHref(tile.href, tile.id);
  return (
    <Link
      href={href}
      className="group relative block min-h-0 overflow-hidden bg-[#efe8dc]"
      style={{ gridArea: tile.area }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={tile.label}
          className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
        />
      ) : null}
      <TileLabel label={tile.label} />
    </Link>
  );
}

/** Shop by Category — images from admin/backend only (`/uploads/...`). */
export function ShopByCategory({ tiles }: { tiles?: CategoryTile[] }) {
  const items = (tiles || []).filter((tile) => tile?.id);
  if (!items.length) return null;

  return (
    <section id="shop-by-category" className="bg-[#f6efe4] py-6 md:py-8">
      <h2 className="text-center font-display text-[1.7rem] font-medium tracking-[-0.02em] text-[#1c1c1c] md:text-[2rem]">
        Shop Siddhmantrit Collection
      </h2>

      <div className="category-mosaic mt-5 hidden w-full overflow-hidden md:grid md:mt-6">
        {items.map((tile) => (
          <Tile key={tile.id} tile={tile} />
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5 px-4 md:hidden">
        {items.map((tile) => {
          const src = resolveBannerUrl(tile.image);
          const href = shopCategoryHref(tile.href, tile.id);
          return (
            <Link
              key={tile.id}
              href={href}
              className="group relative overflow-hidden bg-[#efe8dc]"
              style={{ aspectRatio: "4 / 3" }}
            >
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={src}
                  alt={tile.label}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
              ) : null}
              <TileLabel label={tile.label} compact />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
