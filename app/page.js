import Link from "next/link";
import HomeInput from "@/components/HomeInput";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="mb-8 text-center">
        <p className="mb-3 inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-xs font-semibold tracking-wide text-sky-900">
          Calm, adaptive reading support
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Read anything with less strain.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-slate-700">
          Paste text, add a website link, or upload a photo of a page. LexiLens
          simplifies tough sentences, reads aloud with word highlighting, and
          learns the words you mark as hard.
        </p>
      </section>

      <HomeInput />

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-black/10 bg-white/80 p-4">
          <h2 className="text-sm font-bold text-slate-900">Dyslexia-friendly layout</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Comfortable fonts, wider spacing, soft tint overlays, and a focus mode.
          </p>
        </div>
        <div className="rounded-2xl border border-black/10 bg-white/80 p-4">
          <h2 className="text-sm font-bold text-slate-900">Read aloud &amp; track</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Listen at your own speed while each spoken word highlights gently.
          </p>
        </div>
        <div className="rounded-2xl border border-black/10 bg-white/80 p-4">
          <h2 className="text-sm font-bold text-slate-900">Adapts to you</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Tap hard words to save them privately in your browser — no login needed.
          </p>
        </div>
      </section>

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-5 text-xs text-slate-600">
        <span>
          LexiLens is a reading support tool, never a diagnostic one. All data stays in your browser.
        </span>
        <Link href="/settings" className="font-semibold text-sky-800 hover:underline">
          Customize display →
        </Link>
      </footer>
    </div>
  );
}
