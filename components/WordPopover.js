"use client";

import { splitWordIntoSyllables } from "@/lib/client/words";

export default function WordPopover({
  word,
  hardCount,
  onClose,
  onSpeak,
  onMarkHard,
  onRemoveHard,
}) {
  if (!word) return null;

  const syllables = splitWordIntoSyllables(word);

  return (
    <div
      role="dialog"
      aria-label={`Help for word ${word}`}
      className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md rounded-2xl border border-slate-300 bg-white p-5 shadow-2xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Selected word
          </p>
          <h3 className="mt-1 text-2xl font-bold text-slate-900">{word}</h3>
          {syllables.length > 0 && (
            <p className="mt-1 text-base font-medium text-sky-800">
              {syllables.join(" · ")}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close word helper"
          className="rounded-lg px-2.5 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          ✕
        </button>
      </div>

      {hardCount > 0 && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-1.5 text-sm text-amber-900">
          Marked as hard {hardCount} {hardCount === 1 ? "time" : "times"}.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onSpeak(word)}
          className="flex-1 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
        >
          🔊 Hear word
        </button>

        <button
          type="button"
          onClick={() => onMarkHard(word)}
          className="flex-1 rounded-xl border border-amber-600 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-950 transition hover:bg-amber-100"
        >
          {hardCount > 0 ? "Still hard (+1)" : "Mark as hard"}
        </button>
      </div>

      {hardCount > 0 && (
        <button
          type="button"
          onClick={() => onRemoveHard(word)}
          className="mt-2.5 w-full rounded-lg py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        >
          Remove from saved hard words
        </button>
      )}
    </div>
  );
}
