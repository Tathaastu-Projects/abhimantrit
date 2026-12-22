import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogBySlug, getBlogs } from "@/lib/api";
import { resolveBannerUrl } from "@/lib/format";
import { BlogCover } from "@/components/home/BlogCover";
import { BlogArticleBody } from "@/components/blog/BlogArticleBody";
import { stripBlogHtml } from "@/lib/blogHtml";

function localUpload(url?: string) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url) && !url.includes("/uploads/")) return "";
  return resolveBannerUrl(url);
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogBySlug(slug);
  if (!post) return { title: "Post not found" };
  return {
    title: post.seo?.metaTitle || post.title,
    description: post.seo?.metaDescription || post.excerpt || stripBlogHtml(post.content).slice(0, 160),
  };
}

function formatDate(value?: string) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return value;
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogBySlug(slug);
  if (!post) notFound();

  const { posts } = await getBlogs(1, 6);
  const related = posts.filter((item) => item.slug !== post.slug).slice(0, 3);
  const cover = localUpload(post.coverImage);
  const video = localUpload(post.playbackUrl) || localUpload(post.videoUrl);
  const tag = post.tags?.[0] || "Journal";
  const date = formatDate(post.publishedAt);

  return (
    <article className="bg-white">
      <div className="container-pad py-10 md:py-14">
        <div className="mx-auto max-w-3xl">
        <Link href="/blog" className="text-sm font-medium text-forest hover:underline">
          ← Back to Blog
        </Link>
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-pink">{tag}</p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-ink md:text-5xl">{post.title}</h1>
        <p className="mt-4 text-sm text-ink-soft">
          {[post.author ? `By ${post.author}` : "", date].filter(Boolean).join(" · ")}
        </p>
        {post.excerpt ? <p className="mt-5 text-lg leading-relaxed text-ink-soft">{post.excerpt}</p> : null}

        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            className="mt-8 aspect-[16/9] w-full rounded-3xl object-cover"
          />
        ) : null}

        {video ? (
          <video
            src={video}
            poster={cover || undefined}
            controls
            playsInline
            className="mt-6 aspect-[16/9] w-full rounded-3xl bg-black object-cover"
          />
        ) : !cover && (post.playbackUrl || post.videoUrl) ? (
          <BlogCover
            image={cover}
            video={video}
            className="mt-8 aspect-[16/9] w-full overflow-hidden rounded-3xl bg-[#f3f3f3]"
          />
        ) : null}

        <div className="mt-8">
          <BlogArticleBody content={post.content} />
        </div>
        </div>
      </div>

      {related.length ? (
        <section className="border-t border-[var(--border)] bg-[#fffafb] py-10">
          <div className="container-pad">
            <div className="mx-auto max-w-5xl">
            <h2 className="font-display text-2xl text-ink">More from the Blog</h2>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item._id}
                  href={`/blog/${encodeURIComponent(item.slug || item._id)}`}
                  className="overflow-hidden rounded-2xl border border-[var(--border)] bg-white transition hover:-translate-y-0.5"
                >
                  <BlogCover
                    image={localUpload(item.coverImage)}
                    video={localUpload(item.playbackUrl) || localUpload(item.videoUrl)}
                    className="aspect-[16/10] w-full bg-[#f3f3f3]"
                  />
                  <div className="p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-pink">
                      {item.tags?.[0] || "Journal"}
                    </p>
                    <h3 className="mt-2 font-display text-lg leading-snug text-ink">{item.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
            </div>
          </div>
        </section>
      ) : null}
    </article>
  );
}
