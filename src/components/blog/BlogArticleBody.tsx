import { sanitizeBlogHtml } from "@/lib/blogHtml";

export function BlogArticleBody({ content }: { content?: string }) {
  const html = sanitizeBlogHtml(content);
  if (!html) return null;
  return <div className="blog-article" dangerouslySetInnerHTML={{ __html: html }} />;
}
