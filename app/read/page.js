"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Reader from "@/components/Reader";
import { readSessionText } from "@/lib/client/storage";

export default function ReadPage() {
  const [data, setData] = useState(undefined);

  useEffect(() => {
    setData(readSessionText());
  }, []);

  if (data === undefined) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <p className="text-lg text-slate-700">Loading your reading...</p>
      </div>
    );
  }

  if (!data || !data.paragraphs || data.paragraphs.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-left">
        <h1 className="text-3xl font-bold text-slate-900">Nothing loaded yet</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-700">
          Paste some text, enter a website link, or upload a photo of a page to start reading.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[48px] items-center rounded-xl bg-sky-800 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-sky-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
        >
          Go to start
        </Link>
      </div>
    );
  }

  return <Reader title={data.title} paragraphs={data.paragraphs} />;
}
