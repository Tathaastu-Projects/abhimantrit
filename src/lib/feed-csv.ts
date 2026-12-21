/** Public catalog feed helpers for Meta + Google CSV downloads. */

export function publicSiteFromRequest(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim() || "";
  const protoHeader = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  const proto = protoHeader || (isLocal ? "http" : "https");
  // Use the host that served the feed so /uploads images resolve on the same machine.
  // Local CSV must not point at the live domain — local product files are not on production.
  if (host) return `${proto}://${host}`.replace(/\/$/, "");
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  return "http://localhost:3025";
}

export async function proxyCatalogFeed(
  request: Request,
  kind: "meta" | "google",
): Promise<Response> {
  const api = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/$/, "");
  if (!api) {
    return new Response("NEXT_PUBLIC_API_URL is missing", { status: 500 });
  }
  const site = publicSiteFromRequest(request);
  const url = `${api}/api/store/feeds/${kind}.csv?site=${encodeURIComponent(site)}`;
  const upstream = await fetch(url, { cache: "no-store" });
  const body = await upstream.text();
  return new Response(body, {
    status: upstream.status,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `inline; filename="${kind}.csv"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
