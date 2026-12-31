import Link from "next/link";
import HomeInput from "@/components/HomeInput";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
      <section className="mb-8 max-w-[65ch] text-left">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Read anything with less strain.
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-slate-700">
          Paste text, open a website, or scan a page to simplify hard words, listen aloud with highlighting, and read at your own pace.
        </p>
      </section>

      <HomeInput />

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-5 text-sm text-slate-700">
        <span>
          LexiLens is a reading support tool, never a diagnostic one.
        </span>
        <Link
          href="/settings"
          className="font-semibold text-sky-900 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 rounded"
        >
          Display settings →
        </Link>
      </footer>
    </div>
  );
}
