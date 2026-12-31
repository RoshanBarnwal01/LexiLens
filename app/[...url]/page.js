import Link from "next/link";
import ReaderView from "@/components/ReaderView";
import { getArticle } from "@/lib/extract";

export const dynamic = "force-dynamic";

function parseTargetUrl(segments) {
  if (!Array.isArray(segments) || segments.length === 0) return null;

  const decodedParts = segments.map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });

  let joined = decodedParts.join("/");
  // Normalize collapsed protocol slashes (Next.js collapses https:// to https:/)
  joined = joined.replace(/^(https?):\/([^/])/i, "$1://$2");

  if (!/^https?:\/\//i.test(joined)) {
    joined = `https://${joined}`;
  }

  try {
    const parsed = new URL(joined);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export default async function WebsiteReaderPage({ params }) {
  const resolvedParams = await params;
  const targetUrl = parseTargetUrl(resolvedParams?.url);

  if (!targetUrl) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-slate-900">Invalid website link</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-700">
          Please enter a full web address starting with <code>https://</code> or a domain name like{" "}
          <code>en.wikipedia.org/wiki/Solar_System</code>.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-xl bg-sky-700 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-sky-800"
        >
          ← Back to Start
        </Link>
      </div>
    );
  }

  let article = null;
  let errorText = null;

  try {
    article = await getArticle(targetUrl);
  } catch (err) {
    errorText =
      err?.message || "We could not load readable text from that website right now.";
  }

  if (errorText || !article || !Array.isArray(article.paragraphs) || article.paragraphs.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-slate-900">Could not open this page</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-700">
          {errorText || "No readable article text was found on that page."}
        </p>
        <p className="mt-2 truncate text-xs text-slate-500">{targetUrl.toString()}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl bg-sky-700 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-sky-800"
          >
            Try another link or paste text
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ReaderView
      title={article.title}
      paragraphs={article.paragraphs}
      sourceUrl={article.sourceUrl || targetUrl.toString()}
    />
  );
}
