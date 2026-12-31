"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  clearHardWords,
  readHardWords,
  readSettings,
  removeHardWord,
} from "@/lib/client/storage";
import { createSpeechController, isSpeechSupported } from "@/lib/client/speech";
import { splitWordIntoSyllables } from "@/lib/client/words";

export default function HardWordsPage() {
  const [wordsMap, setWordsMap] = useState({});
  const [speechSupported, setSpeechSupported] = useState(false);
  const [rate, setRate] = useState(0.85);
  const speechRef = useRef(null);

  useEffect(() => {
    setWordsMap(readHardWords());
    setRate(readSettings().rate || 0.85);
    setSpeechSupported(isSpeechSupported());
    speechRef.current = createSpeechController();

    return () => {
      speechRef.current?.stop();
    };
  }, []);

  const sortedWords = useMemo(() => {
    return Object.entries(wordsMap).sort((a, b) => (b[1] || 0) - (a[1] || 0));
  }, [wordsMap]);

  function handleRemove(word) {
    setWordsMap({ ...removeHardWord(word) });
  }

  function handleClearAll() {
    if (!window.confirm("Remove all saved hard words from this browser?")) return;
    setWordsMap({ ...clearHardWords() });
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Saved hard words
          </h1>
          <p className="mt-2 text-base text-slate-700">
            Words you tap and mark as hard while reading are saved here. LexiLens sends up to
            your top 50 words when simplifying text so future readings are easier for you.
          </p>
        </div>

        {sortedWords.length > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-900 transition hover:bg-rose-100"
          >
            Clear all
          </button>
        )}
      </div>

      {sortedWords.length === 0 ? (
        <div className="rounded-3xl border border-black/10 bg-white p-10 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">No saved words yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            While reading any text in LexiLens, tap a tricky word and choose{" "}
            <strong>Mark as hard</strong>. It will appear here with its syllables and audio.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-xl bg-sky-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-800"
          >
            Start reading →
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {sortedWords.map(([word, count]) => {
            const syllables = splitWordIntoSyllables(word);
            return (
              <li
                key={word}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white px-5 py-4 shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="text-xl font-bold text-slate-900">{word}</span>
                    {syllables.length > 1 && (
                      <span className="text-sm font-medium text-sky-800">
                        {syllables.join(" · ")}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Marked {count} {count === 1 ? "time" : "times"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!speechSupported}
                    onClick={() => speechRef.current?.speakWord(word, { rate: Math.min(rate, 0.9) })}
                    className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-semibold text-sky-900 transition hover:bg-sky-100 disabled:opacity-50"
                  >
                    🔊 Hear
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(word)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
