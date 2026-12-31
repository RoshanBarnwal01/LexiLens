"use client";

import { useEffect, useRef } from "react";
import { splitWordIntoSyllables } from "@/lib/client/words";

export default function WordPopover({
  word,
  hardCount,
  onClose,
  onSayIt,
  onMarkHard,
  onRemoveHard,
}) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!word) return;
    closeBtnRef.current?.focus();

    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [word, onClose]);

  if (!word) return null;

  const syllables = splitWordIntoSyllables(word);

  return (
    <div
      role="dialog"
      aria-label={`Word help for ${word}`}
      className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md rounded-2xl border border-slate-300 bg-[#FFFDF7] p-5 shadow-2xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-600">Selected word</p>
          <h3 className="mt-0.5 text-2xl font-bold text-slate-900">{word}</h3>
          {syllables.length > 0 && (
            <p className="mt-1 text-lg font-medium text-sky-900">
              {syllables.join(" · ")}
            </p>
          )}
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close word popover"
          className="min-h-[40px] min-w-[40px] rounded-xl text-base font-semibold text-slate-600 transition hover:bg-slate-200 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
        >
          ✕
        </button>
      </div>

      {hardCount > 0 && (
        <p className="mt-3 rounded-xl bg-amber-100/80 px-3.5 py-2 text-sm text-amber-950">
          Saved as hard {hardCount} {hardCount === 1 ? "time" : "times"}.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => onSayIt(word)}
          className="min-h-[44px] flex-1 rounded-xl bg-sky-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2"
        >
          Say it
        </button>

        <button
          type="button"
          onClick={() => onMarkHard(word)}
          className="min-h-[44px] flex-1 rounded-xl border border-amber-700 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-950 transition hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:ring-offset-2"
        >
          This is hard
        </button>
      </div>

      {hardCount > 0 && (
        <button
          type="button"
          onClick={() => onRemoveHard(word)}
          className="mt-2.5 min-h-[36px] w-full rounded-lg text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
        >
          Remove from saved hard words
        </button>
      )}
    </div>
  );
}
