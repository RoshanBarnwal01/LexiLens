"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ReaderControls from "@/components/ReaderControls";
import WordPopover from "@/components/WordPopover";
import QuizCard from "@/components/QuizCard";
import {
  DEFAULT_SETTINGS,
  getKnownHardWordsList,
  getOverlayTheme,
  getReaderStyle,
  markWordHard,
  normalizeWord,
  readHardWords,
  readSettings,
  removeHardWord,
  saveSettings,
} from "@/lib/client/storage";
import { chunkParagraphs, generateQuiz, simplifyText } from "@/lib/client/api";
import { createSpeechController, isSpeechSupported } from "@/lib/client/speech";
import { splitWordIntoSyllables } from "@/lib/client/words";

export default function ReaderView({ title, paragraphs, sourceUrl }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [hardWordsMap, setHardWordsMap] = useState({});
  const [aiHardWords, setAiHardWords] = useState([]);
  const [simplifiedParagraphs, setSimplifiedParagraphs] = useState(null);
  const [simplifySource, setSimplifySource] = useState(null);
  const [showSimplified, setShowSimplified] = useState(false);
  const [isSimplifying, setIsSimplifying] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const [speechSupported, setSpeechSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeWordIndex, setActiveWordIndex] = useState(-1);

  const [focusMode, setFocusMode] = useState(false);
  const [focusedParagraph, setFocusedParagraph] = useState(0);
  const [showSyllables, setShowSyllables] = useState(false);
  const [selectedWord, setSelectedWord] = useState(null);

  const [quizQuestions, setQuizQuestions] = useState(null);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);

  const speechRef = useRef(null);

  useEffect(() => {
    setSettings(readSettings());
    setHardWordsMap(readHardWords());
    setSpeechSupported(isSpeechSupported());
    speechRef.current = createSpeechController();

    const onSettingsChange = (e) => setSettings(e.detail || readSettings());
    const onHardWordsChange = (e) => setHardWordsMap(e.detail || readHardWords());

    window.addEventListener("lexi:settings-change", onSettingsChange);
    window.addEventListener("lexi:hard-words-change", onHardWordsChange);

    return () => {
      speechRef.current?.stop();
      window.removeEventListener("lexi:settings-change", onSettingsChange);
      window.removeEventListener("lexi:hard-words-change", onHardWordsChange);
    };
  }, []);

  const displayedParagraphs = useMemo(() => {
    if (showSimplified && simplifiedParagraphs && simplifiedParagraphs.length > 0) {
      return simplifiedParagraphs;
    }
    return paragraphs || [];
  }, [showSimplified, simplifiedParagraphs, paragraphs]);

  const aiHardSet = useMemo(() => {
    return new Set(aiHardWords.map((w) => normalizeWord(w)).filter(Boolean));
  }, [aiHardWords]);

  // Flatten paragraphs into indexed words for synchronized speech highlighting
  const tokenizedParagraphs = useMemo(() => {
    let globalIndex = 0;
    return displayedParagraphs.map((paragraph) => {
      const words = paragraph.split(/\s+/).filter(Boolean);
      const tokens = words.map((raw) => {
        const token = { raw, clean: normalizeWord(raw), index: globalIndex };
        globalIndex += 1;
        return token;
      });
      return tokens;
    });
  }, [displayedParagraphs]);

  const fullText = useMemo(() => displayedParagraphs.join("\n\n"), [displayedParagraphs]);
  const overlayTheme = getOverlayTheme(settings.overlay);
  const readerStyle = getReaderStyle(settings);

  async function handleSimplify() {
    if (!paragraphs || paragraphs.length === 0) return;
    setIsSimplifying(true);
    setErrorMessage(null);
    setStatusMessage("Simplifying text to match your level...");
    speechRef.current?.stop();
    setIsSpeaking(false);
    setIsPaused(false);
    setActiveWordIndex(-1);

    try {
      const chunks = chunkParagraphs(paragraphs, 2000);
      const knownWords = getKnownHardWordsList(50);
      const simplifiedParts = [];
      const collectedHard = new Set();
      let usedSource = "gemini";

      for (const chunk of chunks) {
        const res = await simplifyText({
          text: chunk,
          level: settings.level,
          knownWords,
        });
        simplifiedParts.push(
          ...res.simplifiedText
            .split(/\n\s*\n+/)
            .map((p) => p.trim())
            .filter(Boolean)
        );
        for (const w of res.hardWords) collectedHard.add(w);
        if (res.source === "fallback") usedSource = "fallback";
      }

      setSimplifiedParagraphs(simplifiedParts);
      setAiHardWords(Array.from(collectedHard));
      setSimplifySource(usedSource);
      setShowSimplified(true);
      setStatusMessage(
        usedSource === "gemini"
          ? "Showing simplified text. Click any word to hear it or mark it as hard."
          : "Simplified using offline fallback rules while AI is unavailable."
      );
    } catch (err) {
      setStatusMessage(null);
      setErrorMessage(err.message || "Could not simplify this text right now.");
    } finally {
      setIsSimplifying(false);
    }
  }

  function handleSpeakToggle() {
    if (!speechRef.current || !fullText) return;

    if (isSpeaking && !isPaused) {
      speechRef.current.pause();
      setIsPaused(true);
      return;
    }

    if (isSpeaking && isPaused) {
      speechRef.current.resume();
      setIsPaused(false);
      return;
    }

    setErrorMessage(null);
    setIsSpeaking(true);
    setIsPaused(false);
    setActiveWordIndex(0);

    speechRef.current.speak(fullText, {
      rate: settings.rate,
      onBoundary: (wordIndex) => {
        setActiveWordIndex(wordIndex);
      },
      onEnd: () => {
        setIsSpeaking(false);
        setIsPaused(false);
        setActiveWordIndex(-1);
      },
      onError: (err) => {
        setIsSpeaking(false);
        setIsPaused(false);
        setActiveWordIndex(-1);
        setErrorMessage(err.message || "Could not read this text aloud.");
      },
    });
  }

  function handleSpeakStop() {
    speechRef.current?.stop();
    setIsSpeaking(false);
    setIsPaused(false);
    setActiveWordIndex(-1);
  }

  function handleLevelChange(level) {
    const next = saveSettings({ ...settings, level });
    setSettings(next);
  }

  function handleRateChange(rate) {
    const next = saveSettings({ ...settings, rate });
    setSettings(next);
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
    if (!fullText) return;
    setIsLoadingQuiz(true);
    setErrorMessage(null);
    try {
      const res = await generateQuiz(fullText.slice(0, 6000));
      setQuizQuestions(res.questions);
    } catch (err) {
      setErrorMessage(err.message || "Could not create a quiz right now.");
    } finally {
      setIsLoadingQuiz(false);
    }
  }

  function renderWordToken(token) {
    const isActive = token.index === activeWordIndex;
    const isSavedHard = token.clean && Boolean(hardWordsMap[token.clean]);
    const isAiHard = token.clean && aiHardSet.has(token.clean);

    let displayText = token.raw;
    if (showSyllables && token.clean && token.clean.length > 4) {
      const parts = splitWordIntoSyllables(token.clean);
      if (parts.length > 1) {
        const leading = token.raw.match(/^[^a-zA-Z0-9]*/)?.[0] || "";
        const trailing = token.raw.match(/[^a-zA-Z0-9]*$/)?.[0] || "";
        const joined = parts.join("·");
        displayText = `${leading}${
          token.raw[leading.length] === token.raw[leading.length]?.toUpperCase()
            ? joined.charAt(0).toUpperCase() + joined.slice(1)
            : joined
        }${trailing}`;
      }
    }

    const highlightClass = isActive
      ? "bg-yellow-300 text-slate-950 rounded px-0.5 shadow-sm"
      : isSavedHard
        ? "underline decoration-amber-600 decoration-2 underline-offset-4 hover:bg-amber-200/60 rounded px-0.5"
        : isAiHard
          ? "underline decoration-dotted decoration-sky-700 underline-offset-4 hover:bg-sky-200/50 rounded px-0.5"
          : "hover:bg-black/5 rounded px-0.5";

    return (
      <span key={token.index}>
        <button
          type="button"
          onClick={() => {
            if (token.clean) setSelectedWord(token.clean);
          }}
          className={`inline cursor-pointer border-0 bg-transparent text-left font-inherit transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${highlightClass}`}
        >
          {displayText}
        </button>{" "}
      </span>
    );
  }

  return (
    <div
      className="min-h-[calc(100vh-65px)] transition-colors duration-200"
      style={{ backgroundColor: overlayTheme.bg, color: overlayTheme.text }}
    >
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Top metadata */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          <Link href="/" className="font-medium text-sky-800 hover:underline">
            ← Choose another text
          </Link>
          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate max-w-xs text-slate-600 hover:text-slate-900 hover:underline"
            >
              Original page ↗
            </a>
          )}
        </div>

        {/* Title */}
        <h1 className="mb-5 text-3xl font-bold tracking-tight sm:text-4xl">
          {title || "Your Reading"}
        </h1>

        {/* Controls */}
        <div className="sticky top-[73px] z-20 mb-6">
          <ReaderControls
            isSimplified={showSimplified}
            isSimplifying={isSimplifying}
            level={settings.level}
            onLevelChange={handleLevelChange}
            onSimplify={handleSimplify}
            onToggleView={() => setShowSimplified((prev) => !prev)}
            hasSimplified={Boolean(simplifiedParagraphs && simplifiedParagraphs.length > 0)}
            speechSupported={speechSupported}
            isSpeaking={isSpeaking}
            isPaused={isPaused}
            onSpeakToggle={handleSpeakToggle}
            onSpeakStop={handleSpeakStop}
            rate={settings.rate}
            onRateChange={handleRateChange}
            focusMode={focusMode}
            onToggleFocusMode={() => setFocusMode((prev) => !prev)}
            showSyllables={showSyllables}
            onToggleSyllables={() => setShowSyllables((prev) => !prev)}
          />
        </div>

        {/* Status & Errors */}
        {statusMessage && (
          <div
            role="status"
            className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950"
          >
            <span>{statusMessage}</span>
            {simplifySource && (
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-sky-800 border border-sky-200">
                {simplifySource === "gemini" ? "Gemini AI" : "Fallback"}
              </span>
            )}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            {errorMessage}
          </div>
        )}

        {/* Helpful legend */}
        <p className="mb-5 text-sm opacity-75">
          Tap any word to hear it aloud, see its syllables, or mark it as hard.
          Words underlined in amber are saved in your Hard Words list.
        </p>

        {/* Main reading area */}
        <article
          className="rounded-2xl border border-black/10 p-6 shadow-sm sm:p-10"
          style={readerStyle}
        >
          <div className="mx-auto max-w-[65ch] space-y-6">
            {tokenizedParagraphs.map((tokens, pIdx) => {
              const isDimmed = focusMode && pIdx !== focusedParagraph;
              return (
                <p
                  key={pIdx}
                  onClick={() => {
                    if (focusMode) setFocusedParagraph(pIdx);
                  }}
                  className={`rounded-xl px-2 py-1.5 transition-opacity duration-150 ${
                    isDimmed
                      ? "opacity-25 hover:opacity-60 cursor-pointer"
                      : focusMode
                        ? "opacity-100 ring-2 ring-amber-400/70 bg-white/50"
                        : "opacity-100"
                  }`}
                >
                  {tokens.map(renderWordToken)}
                </p>
              );
            })}
          </div>
        </article>

        {/* Optional comprehension check */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBuildQuiz}
            disabled={isLoadingQuiz}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          >
            {isLoadingQuiz ? "Creating quick check..." : "Check my understanding"}
          </button>
          <Link
            href="/words"
            className="text-sm font-medium text-sky-800 hover:underline"
          >
            View saved hard words ({Object.keys(hardWordsMap).length}) →
          </Link>
        </div>

        {quizQuestions && (
          <QuizCard
            questions={quizQuestions}
            onClose={() => setQuizQuestions(null)}
          />
        )}

        <footer className="mt-12 border-t border-black/10 pt-5 text-xs opacity-70">
          LexiLens is a reading support tool designed to make text easier to read. It is not a diagnostic tool.
        </footer>
      </div>

      <WordPopover
        word={selectedWord}
        hardCount={selectedWord ? hardWordsMap[selectedWord] || 0 : 0}
        onClose={() => setSelectedWord(null)}
        onSpeak={(word) => speechRef.current?.speakWord(word, { rate: Math.min(settings.rate, 0.9) })}
        onMarkHard={handleMarkHard}
        onRemoveHard={handleRemoveHard}
      />
    </div>
  );
}
