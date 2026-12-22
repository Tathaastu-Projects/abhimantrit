import Link from "next/link";
import { getAllBlogs } from "@/lib/api";
import { resolveBannerUrl } from "@/lib/format";
import { BlogCover } from "@/components/home/BlogCover";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return buildPageMetadata("blog");
}

function localUpload(url?: string) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url) && !url.includes("/uploads/")) return "";
  return resolveBannerUrl(url);
}

function coverSrc(post: { coverImage?: string; playbackUrl?: string; videoUrl?: string }) {
  if (post.coverImage) return localUpload(post.coverImage);
  const video = localUpload(post.playbackUrl || post.videoUrl);
  if (video.endsWith(".mp4")) return video.replace(/\.mp4$/, ".jpg");
  return "";
}

function videoSrc(post: { playbackUrl?: string; videoUrl?: string }) {
  return localUpload(post.playbackUrl || post.videoUrl);
}

export default async function BlogIndexPage() {
  const posts = await getAllBlogs();

  return (
    <div className="container-pad py-12">
      <Link href="/" className="text-sm font-medium text-forest hover:underline">
        ← Back to Home
      </Link>
      <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-pink">Learn</p>
      <h1 className="mt-2 font-display text-4xl md:text-5xl">All Blogs</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Guides on Rudraksha, gemstones and intention-led living from Siddhmantrit.
      </p>

      {!posts.length ? (
        <p className="mt-10 text-ink-soft">No posts yet.</p>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post._id}
              href={`/blog/${encodeURIComponent(post.slug || post._id)}`}
              className="group flex flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-white/45 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <BlogCover
                image={coverSrc(post)}
                video={videoSrc(post)}
                className="aspect-[16/10] w-full bg-[#f3f3f3]"
              />
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-pink">
                  {post.tags?.[0] || "Journal"}
                </p>
                <h2 className="mt-2 font-display text-2xl text-ink">{post.title}</h2>
                {post.excerpt ? (
                  <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{post.excerpt}</p>
                ) : null}
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  <p className="text-xs text-ink-soft">
                    {post.publishedAt
                      ? new Date(post.publishedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                      : ""}
                  </p>
                  <span className="text-xs font-semibold text-forest group-hover:underline">
                    Read article →
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
