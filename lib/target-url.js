// TEMPORARY FRONTEND STUB — Backend will replace this file with full URL validation & SSRF protection.
export function buildTargetUrl(segments, query = {}) {
  if (!Array.isArray(segments) || segments.length === 0) {
    throw new Error("Please provide a valid website address.");
  }

  const decoded = segments.map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });

  let raw = decoded.join("/").replace(/^(https?):\/([^/])/i, "$1://$2");
  if (!/^https?:\/\//i.test(raw)) {
    raw = `https://${raw}`;
  }

  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https links are supported.");
  }

  if (query && typeof query === "object") {
    Object.entries(query).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((v) => url.searchParams.append(key, String(v)));
      } else if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url;
}
