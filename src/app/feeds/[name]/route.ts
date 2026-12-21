import { proxyCatalogFeed } from "@/lib/feed-csv";

type Props = { params: Promise<{ name: string }> };

export async function GET(request: Request, { params }: Props) {
  const { name } = await params;
  const file = String(name || "").trim().toLowerCase();
  if (file === "google.csv") return proxyCatalogFeed(request, "google");
  if (file === "meta.csv" || file === "fb_feed.csv") return proxyCatalogFeed(request, "meta");
  return new Response("Feed not found", { status: 404 });
}
