const SITE_ORIGIN = "https://lifeloggerz.com";
const COUNT_ORIGIN = "https://v.lifeloggerz.com";

function toAbsolute(url: string): string {
  try { return new URL(url, SITE_ORIGIN).toString(); }
  catch { return SITE_ORIGIN; }
}

function parseCounterKeyFromDHref(url: string): string | null {
  try {
    const u = new URL(url, SITE_ORIGIN);
    const m = u.pathname.match(/^\/d\/([^/]+)\/(.+)$/);
    if (!m) return null;
    return `${m[1]}/${decodeURIComponent(m[2])}`;
  } catch { return null; }
}

function deriveKeyFromPropsOrFilename(url: string, type?: string, slug?: string): string {
  if (type && slug) return `${type}/${slug}`;

  const u = new URL(url, SITE_ORIGIN);
  const last = (u.pathname.split("/").pop() || "").toLowerCase();
  const inferredSlug = last.replace(/\.[^.]+$/, "") || "file";
  const inferredType = (last.split(".").pop() || "file").toLowerCase();

  return `${inferredType}/${inferredSlug}`;
}

// Both the template library and the homepage must use the same download keys.
export function downloadDetails({ href, downloadKey, type, slug }: {
  href: string;
  downloadKey?: string;
  type?: string;
  slug?: string;
}) {
  const counterKey =
    downloadKey ||
    parseCounterKeyFromDHref(href) ||
    deriveKeyFromPropsOrFilename(href, type, slug);

  const finalUrl = toAbsolute(href);
  const [keyType, keySlug] = counterKey.split("/", 2);
  const dlHref = `/d/${encodeURIComponent(keyType)}/${encodeURIComponent(keySlug)}?to=${encodeURIComponent(finalUrl)}`;
  const countUrl = `${COUNT_ORIGIN}/count/downloads?key=${encodeURIComponent(counterKey)}`;

  const isSameOrigin = finalUrl.startsWith(SITE_ORIGIN);
  const looksLikeFile =
    /\.(pdf|docx?|xlsx?|pptx?|zip|png|jpe?g|gif|csv|txt|mp3|mp4|webm|wav)$/i.test(finalUrl);
  const addDownloadAttr = isSameOrigin && looksLikeFile;
  return { dlHref, counterKey, countUrl, addDownloadAttr };
}
