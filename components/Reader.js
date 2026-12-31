"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ReadAloud from "@/components/ReadAloud";
import WordPopover from "@/components/WordPopover";
import SettingsControls from "@/components/SettingsControls";
import QuizCard from "@/components/QuizCard";
import {
  DEFAULT_SETTINGS,
  getKnownHardWordsList,
  getReaderStyle,
  getSettingsCssVars,
  markWordHard,
  normalizeWord,
  readHardWords,
  readSettings,
  removeHardWord,
  saveSettings,
} from "@/lib/client/storage";
import { generateQuiz, simplifyText, splitParagraphForApi } from "@/lib/client/api";
import { isSpeechSupported } from "@/lib/client/speech";
import { splitWordIntoSyllables } from "@/lib/client/words";

export default function Reader({ title, paragraphs = [], sourceUrl }) {
  const [mounted, setMounted] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [hardWordsMap, setHardWordsMap] = useState({});

  // Original vs Simplified & level
  const [showSimplified, setShowSimplified] = useState(true);
  const [level, setLevel] = useState(DEFAULT_SETTINGS.level);

  // Per-paragraph simplification state:
  // { [idx]: { status: "idle"|"loading"|"done"|"error", text: string, hardWords: string[], source: "gemini"|"fallback" } }
  const [paraResults, setParaResults] = useState({});
  const queuedRef = useRef(new Set());
  const queueRef = useRef([]);
  const processingRef = useRef(false);
  const paraRefs = useRef({});

  // Highlight state from ReadAloud
  const [highlight, setHighlight] = useState({ wordIndex: -1, sentenceRange: null });

  // Reading aids
  const [focusMode, setFocusMode] = useState(false);
  const [focusedParagraph, setFocusedParagraph] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedWord, setSelectedWord] = useState(null);

  // Optional quiz
  const [quizQuestions, setQuizQuestions] = useState(null);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);
  const [quizError, setQuizError] = useState(null);

  useEffect(() => {
    setMounted(true);
    const loaded = readSettings();
    setSettings(loaded);
    setLevel(loaded.level || "easy");
    setHardWordsMap(readHardWords());

    const onSettingsChange = (e) => {
      const next = e.detail || readSettings();
      setSettings(next);
    };
    const onHardWordsChange = (e) => {
      setHardWordsMap(e.detail || readHardWords());
    };

    window.addEventListener("lexi:settings-change", onSettingsChange);
    window.addEventListener("lexi:hard-words-change", onHardWordsChange);
    return () => {
      window.removeEventListener("lexi:settings-change", onSettingsChange);
      window.removeEventListener("lexi:hard-words-change", onHardWordsChange);
    };
  }, []);

  // Reset paragraph simplification queue whenever source paragraphs or level change
  useEffect(() => {
    queuedRef.current = new Set();
    queueRef.current = [];
    processingRef.current = false;
    setParaResults({});
  }, [paragraphs, level]);

  const processQueue = useCallback(async () => {
    if (processingRef.current) return;
    processingRef.current = true;

    try {
      while (queueRef.current.length > 0) {
        const idx = queueRef.current.shift();
        const original = paragraphs[idx];
        if (!original) continue;

        setParaResults((prev) => ({
          ...prev,
          [idx]: { status: "loading", text: original, hardWords: [], source: null },
        }));

        try {
          const chunks = splitParagraphForApi(original, 2000);
          const knownWords = getKnownHardWordsList(50);
          const simplifiedParts = [];
          const hardSet = new Set();
          let source = "gemini";

          for (const chunk of chunks) {
            const res = await simplifyText({ text: chunk, level, knownWords });
            simplifiedParts.push(res.simplifiedText.trim());
            for (const w of res.hardWords) hardSet.add(normalizeWord(w));
            if (res.source === "fallback") source = "fallback";
          }

          setParaResults((prev) => ({
            ...prev,
            [idx]: {
              status: "done",
              text: simplifiedParts.join(" "),
              hardWords: Array.from(hardSet).filter(Boolean),
              source,
            },
          }));
        } catch {
          // Graceful fallback: show original text on failure
          setParaResults((prev) => ({
            ...prev,
            [idx]: {
              status: "error",
              text: original,
              hardWords: [],
              source: null,
            },
          }));
        }
      }
    } finally {
      processingRef.current = false;
    }
  }, [paragraphs, level]);

  const enqueueParagraph = useCallback(
    (idx) => {
      if (queuedRef.current.has(idx)) return;
      queuedRef.current.add(idx);
      queueRef.current.push(idx);
      processQueue();
    },
    [processQueue]
  );

  // Lazy simplify paragraphs as they scroll near the viewport
  useEffect(() => {
    if (!mounted || !showSimplified || paragraphs.length === 0) return;

    if (typeof IntersectionObserver === "undefined") {
      paragraphs.forEach((_, idx) => enqueueParagraph(idx));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-para-index"));
            if (Number.isInteger(idx)) {
              enqueueParagraph(idx);
            }
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "320px 0px" }
    );

    paragraphs.forEach((_, idx) => {
      const el = paraRefs.current[idx];
      if (el && !queuedRef.current.has(idx)) {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [mounted, showSimplified, paragraphs, level, enqueueParagraph]);

  const displayedParagraphs = useMemo(() => {
    return paragraphs.map((orig, idx) => {
      if (!showSimplified) return orig;
      const res = paraResults[idx];
      if (res && res.status === "done" && res.text) return res.text;
      return orig;
    });
  }, [paragraphs, paraResults, showSimplified]);

  const usedFallback = useMemo(() => {
    return Object.values(paraResults).some((r) => r?.source === "fallback");
  }, [paraResults]);

  const combinedHardWords = useMemo(() => {
    const set = new Set(Object.keys(hardWordsMap));
    Object.values(paraResults).forEach((r) => {
      (r?.hardWords || []).forEach((w) => set.add(normalizeWord(w)));
    });
    return set;
  }, [hardWordsMap, paraResults]);

  // Flatten paragraphs into indexed word tokens matching ReadAloud sentence order
  const tokenizedParagraphs = useMemo(() => {
    let globalIndex = 0;
    return displayedParagraphs.map((para) => {
      const words = para.split(/\s+/).filter(Boolean);
      return words.map((raw) => {
        const token = { raw, clean: normalizeWord(raw), index: globalIndex };
        globalIndex += 1;
        return token;
      });
    });
  }, [displayedParagraphs]);

  function handleSettingChange(key, value) {
    const next = saveSettings({ ...settings, [key]: value });
    setSettings(next);
    if (key === "level") setLevel(value);
  }

  function handleSayWord(word) {
    if (!isSpeechSupported() || !word) return;
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(word);
    utterance.rate = Math.min(1.2, Math.max(0.5, Number(settings.rate) || 0.85));
    utterance.lang = "en-US";
    window.speechSynthesis.speak(utterance);
  }

  function handleMarkHard(word) {
    const updated = markWordHard(word);
    setHardWordsMap({ ...updated });
  }

  function handleRemoveHard(word) {
    const updated = removeHardWord(word);
    setHardWordsMap({ ...updated });
  }

  async function handleBuildQuiz() {
    setIsLoadingQuiz(true);
    setQuizError(null);
    try {
      const text = displayedParagraphs.join("\n\n").slice(0, 6000);
      const res = await generateQuiz(text);
      setQuizQuestions(res.questions);
    } catch (err) {
      setQuizError(err?.message || "Could not build a quick check right now.");
    } finally {
      setIsLoadingQuiz(false);
    }
  }

  const cssVars = getSettingsCssVars(settings);
  const readerStyle = getReaderStyle(settings);

  function renderWord(token) {
    const isSpokenWord = token.index === highlight.wordIndex;
    const isInSpokenSentence =
      highlight.wordIndex === -1 &&
      highlight.sentenceRange &&
      token.index >= highlight.sentenceRange.start &&
      token.index <= highlight.sentenceRange.end;

    const isSavedHard = token.clean && Boolean(hardWordsMap[token.clean]);
    const isHard = token.clean && combinedHardWords.has(token.clean);

    let label = token.raw;
    if (isHard && token.clean.length > 4) {
      const parts = splitWordIntoSyllables(token.clean);
      if (parts.length > 1) {
        const leading = token.raw.match(/^[^a-zA-Z0-9]*/)?.[0] || "";
        const trailing = token.raw.match(/[^a-zA-Z0-9]*$/)?.[0] || "";
        const joined = parts.join("·");
        const firstChar = token.raw[leading.length];
        const cased =
          firstChar && firstChar === firstChar.toUpperCase()
            ? joined.charAt(0).toUpperCase() + joined.slice(1)
            : joined;
        label = `${leading}${cased}${trailing}`;
      }
    }

    let stateClass = "hover:bg-black/5 rounded px-0.5";
    if (isSpokenWord) {
      stateClass = "bg-amber-300 text-slate-950 rounded px-0.5 shadow-sm";
    } else if (isInSpokenSentence) {
      stateClass = "bg-amber-100 text-slate-950 rounded px-0.5";
    } else if (isSavedHard) {
      stateClass =
        "bg-amber-200/60 underline decoration-amber-700 decoration-2 underline-offset-4 rounded px-0.5 hover:bg-amber-200";
    } else if (isHard) {
      stateClass =
        "bg-sky-100/70 underline decoration-sky-700 decoration-1 underline-offset-4 rounded px-0.5 hover:bg-sky-200/70";
    }

    return (
      <span key={token.index}>
        <button
          type="button"
          onClick={() => {
            if (token.clean) setSelectedWord(token.clean);
          }}
          className={`inline cursor-pointer border-0 bg-transparent text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 ${stateClass}`}
        >
          {label}
        </button>{" "}
      </span>
    );
  }

  return (
    <div
      style={cssVars}
      className="min-h-[calc(100vh-65px)] bg-[var(--lexi-bg)] text-[var(--lexi-text)] transition-colors duration-200"
    >
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Back link & source */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link
            href="/"
            className="font-semibold text-sky-900 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 rounded"
          >
            ← Back to start
          </Link>
          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="max-w-xs truncate text-slate-700 hover:text-slate-950 hover:underline"
            >
              View original page ↗
            </a>
          )}
        </div>

        <h1 className="mb-5 text-3xl font-bold tracking-tight sm:text-4xl">
          {title || "Your reading"}
        </h1>

        {/* Main toolbar */}
        <div
          role="toolbar"
          aria-label="Reader controls"
          className="sticky top-[73px] z-20 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-[#FFFDF7]/95 p-3 shadow-sm backdrop-blur"
        >
          <ReadAloud
            paragraphs={displayedParagraphs}
            rate={settings.rate}
            onRateChange={(nextRate) => handleSettingChange("rate", nextRate)}
            onHighlightChange={setHighlight}
          />

          <div className="flex flex-wrap items-center gap-2">
            {/* Original / Simplified toggle */}
            <div className="flex rounded-xl border border-slate-300 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setShowSimplified(false)}
                aria-pressed={!showSimplified}
                className={`min-h-[40px] rounded-lg px-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 ${
                  !showSimplified ? "bg-white text-slate-950 shadow-sm" : "text-slate-700"
                }`}
              >
                Original
              </button>
              <button
                type="button"
                onClick={() => setShowSimplified(true)}
                aria-pressed={showSimplified}
                className={`min-h-[40px] rounded-lg px-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 ${
                  showSimplified ? "bg-white text-sky-900 shadow-sm" : "text-slate-700"
                }`}
              >
                Simplified
              </button>
            </div>

            {/* Level switch */}
            {showSimplified && (
              <select
                value={level}
                onChange={(e) => {
                  const nextLevel = e.target.value === "medium" ? "medium" : "easy";
                  handleSettingChange("level", nextLevel);
                }}
                aria-label="Simplification level"
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-sky-700 focus:outline-none"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
              </select>
            )}

            <button
              type="button"
              onClick={() => setFocusMode((prev) => !prev)}
              aria-pressed={focusMode}
              className={`min-h-[44px] rounded-xl border px-3.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 ${
                focusMode
                  ? "border-amber-700 bg-amber-100 text-amber-950"
                  : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
              }`}
            >
              Focus
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-expanded={settingsOpen}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
            >
              Display
            </button>
          </div>
        </div>

        {/* Fallback notice */}
        {showSimplified && usedFallback && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-950"
          >
            Using offline fallback simplification until the live AI service is connected.
          </div>
        )}

        <div className={`grid gap-6 ${settingsOpen ? "lg:grid-cols-[1fr_300px]" : "grid-cols-1"}`}>
          {/* Reader body */}
          <article
            className="rounded-2xl border border-black/10 p-6 shadow-sm sm:p-10"
            style={readerStyle}
          >
            <p className="mb-6 max-w-[65ch] text-sm opacity-75">
              Click any word to see syllables, hear it read aloud, or mark it as hard.
            </p>

            <div className="max-w-[65ch] space-y-6 text-left">
              {paragraphs.map((orig, pIdx) => {
                const state = paraResults[pIdx];
                const isLoading = showSimplified && state?.status === "loading";
                const isDimmed = focusMode && pIdx !== focusedParagraph;

                return (
                  <div
                    key={pIdx}
                    data-para-index={pIdx}
                    ref={(el) => {
                      paraRefs.current[pIdx] = el;
                    }}
                    onClick={() => {
                      if (focusMode) setFocusedParagraph(pIdx);
                    }}
                    className={`rounded-xl px-2 py-1.5 transition-opacity duration-150 ${
                      isDimmed
                        ? "cursor-pointer opacity-25 hover:opacity-60"
                        : focusMode
                          ? "bg-white/50 opacity-100 ring-2 ring-amber-400/70"
                          : "opacity-100"
                    }`}
                  >
                    {isLoading ? (
                      <div aria-label="Simplifying paragraph" className="space-y-2.5 py-1">
                        <div className="h-5 w-full animate-pulse rounded bg-black/10" />
                        <div className="h-5 w-11/12 animate-pulse rounded bg-black/10" />
                        <div className="h-5 w-4/5 animate-pulse rounded bg-black/10" />
                      </div>
                    ) : (
                      <p>
                        {(tokenizedParagraphs[pIdx] || []).map(renderWord)}
                      </p>
                    )}

                    {showSimplified && state?.status === "error" && (
                      <p className="mt-1 text-xs opacity-70">
                        Could not simplify this paragraph. Showing original text.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </article>

          {/* Optional side panel for settings */}
          {settingsOpen && (
            <aside
              aria-label="Reading display settings"
              className="h-fit rounded-2xl border border-black/10 bg-[#FFFDF7] p-5 shadow-sm lg:sticky lg:top-[152px]"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Display settings</h2>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="Close settings panel"
                  className="rounded-lg px-2 py-1 text-sm text-slate-600 hover:bg-slate-200"
                >
                  ✕
                </button>
              </div>
              <SettingsControls
                settings={settings}
                onChange={handleSettingChange}
                compact
              />
            </aside>
          )}
        </div>

        {/* Optional comprehension check */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBuildQuiz}
            disabled={isLoadingQuiz}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:opacity-60"
          >
            {isLoadingQuiz ? "Creating quick check..." : "Check understanding"}
          </button>

          <Link
            href="/words"
            className="text-sm font-semibold text-sky-900 hover:underline"
          >
            Saved hard words ({Object.keys(hardWordsMap).length}) →
          </Link>
        </div>

        {quizError && (
          <p role="alert" className="mt-3 text-sm text-rose-800">
            {quizError}
          </p>
        )}

        {quizQuestions && (
          <QuizCard
            questions={quizQuestions}
            onClose={() => setQuizQuestions(null)}
          />
        )}

        <footer className="mt-10 border-t border-black/10 pt-5 text-xs opacity-75">
          LexiLens is a reading support tool, never a diagnostic one. Your words and preferences stay in your browser.
        </footer>
      </div>

      <WordPopover
        word={selectedWord}
        hardCount={selectedWord ? hardWordsMap[selectedWord] || 0 : 0}
        onClose={() => setSelectedWord(null)}
        onSayIt={handleSayWord}
        onMarkHard={handleMarkHard}
        onRemoveHard={handleRemoveHard}
      />
    </div>
  );
}
