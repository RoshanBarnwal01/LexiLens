import Link from "next/link";
import { notFound } from "next/navigation";
import Reader from "@/components/Reader";
import { buildTargetUrl } from "@/lib/target-url";
import { getArticle } from "@/lib/extract";

export const dynamic = "force-dynamic";

const ASSET_EXTENSION = /\.(ico|png|jpg|jpeg|svg|gif|webp|woff2?|css|js|map|json)$/i;

export default async function WebsiteReaderPage({ params, searchParams }) {
  const { url } = await params;
  const query = await searchParams;

  const joinedPath = Array.isArray(url) ? url.join("/") : "";
  if (!joinedPath || ASSET_EXTENSION.test(joinedPath) || joinedPath.startsWith("_next")) {
    notFound();
  }

  let targetUrl = null;
  let errorText = null;
  let article = null;

  try {
    targetUrl = buildTargetUrl(url, query);
    article = await getArticle(targetUrl);
  } catch (err) {
    errorText =
      err?.message || "We could not load readable text from that website right now.";
  }

  if (
    errorText ||
    !article ||
    !Array.isArray(article.paragraphs) ||
    article.paragraphs.length === 0
  ) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-left">
        <h1 className="text-3xl font-bold text-slate-900">Could not open this page</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-700">
          {errorText || "No readable article text was found on that page."}
        </p>
        {targetUrl && (
          <p className="mt-2 break-all text-xs text-slate-600">{targetUrl.toString()}</p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center rounded-xl bg-sky-800 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-sky-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
          >
            Paste the text instead
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Reader
      title={article.title}
      paragraphs={article.paragraphs}
      sourceUrl={article.sourceUrl || targetUrl.toString()}
    />
  );
}
