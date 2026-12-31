"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { findWordIndexAtChar, isSpeechSupported, tokenizeText } from "@/lib/client/speech";

function splitParagraphIntoSentences(text) {
  const raw = String(text || "").trim();
  if (!raw) return [];
  const matches = raw.match(/[^.!?]+[.!?]*\s*/g) || [raw];
  return matches.map((s) => s.trim()).filter(Boolean);
}

/**
 * Build an ordered list of sentences across all paragraphs, tracking each
 * sentence's word offset range inside the flattened reader word array.
 */
function buildSentencePlan(paragraphs) {
  const plan = [];
  let globalWordOffset = 0;

  paragraphs.forEach((paragraph, pIdx) => {
    const sentences = splitParagraphIntoSentences(paragraph);
    sentences.forEach((sentence) => {
      const tokens = tokenizeText(sentence);
      plan.push({
        text: sentence,
        paragraphIndex: pIdx,
        tokens,
        wordStart: globalWordOffset,
        wordEnd: globalWordOffset + tokens.length - 1,
      });
      globalWordOffset += tokens.length;
    });
  });

  return plan;
}

export default function ReadAloud({
  paragraphs,
  rate = 0.9,
  onRateChange,
  onHighlightChange,
}) {
  const [supported, setSupported] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [sentenceIndex, setSentenceIndex] = useState(-1);

  const plan = useMemo(() => buildSentencePlan(paragraphs || []), [paragraphs]);
  const textKey = useMemo(() => (paragraphs || []).join("\n\n"), [paragraphs]);

  const activeRef = useRef(false);
  const boundaryTimerRef = useRef(null);
  const sawBoundaryRef = useRef(false);
  const currentIdxRef = useRef(0);

  function clearBoundaryTimer() {
    if (boundaryTimerRef.current) {
      window.clearTimeout(boundaryTimerRef.current);
      boundaryTimerRef.current = null;
    }
  }

  function cancelSpeech() {
    activeRef.current = false;
    clearBoundaryTimer();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
    setSentenceIndex(-1);
    onHighlightChange?.({ wordIndex: -1, sentenceRange: null });
  }

  useEffect(() => {
    setSupported(isSpeechSupported());
    return () => {
      cancelSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cancel whenever the displayed text changes
  useEffect(() => {
    cancelSpeech();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textKey]);

  function speakSentence(idx) {
    if (!activeRef.current || idx < 0 || idx >= plan.length) {
      cancelSpeech();
      return;
    }

    const item = plan[idx];
    currentIdxRef.current = idx;
    sawBoundaryRef.current = false;
    setSentenceIndex(idx);

    // Highlight the whole sentence initially until boundary events arrive
    onHighlightChange?.({
      wordIndex: -1,
      sentenceRange: { start: item.wordStart, end: item.wordEnd },
    });

    const utterance = new window.SpeechSynthesisUtterance(item.text);
    utterance.rate = Math.min(1.6, Math.max(0.5, Number(rate) || 0.9));
    utterance.lang = "en-US";

    clearBoundaryTimer();
    // If no boundary event arrives shortly, keep whole-sentence highlight
    boundaryTimerRef.current = window.setTimeout(() => {
      if (!sawBoundaryRef.current && activeRef.current) {
        onHighlightChange?.({
          wordIndex: -1,
          sentenceRange: { start: item.wordStart, end: item.wordEnd },
        });
      }
    }, 450);

    utterance.onboundary = (event) => {
      if (!activeRef.current) return;
      if (event.name === "word" || typeof event.charIndex === "number") {
        sawBoundaryRef.current = true;
        clearBoundaryTimer();
        const localWordIdx = findWordIndexAtChar(item.tokens, event.charIndex);
        const globalWordIdx = localWordIdx >= 0 ? item.wordStart + localWordIdx : -1;
        onHighlightChange?.({
          wordIndex: globalWordIdx,
          sentenceRange: { start: item.wordStart, end: item.wordEnd },
        });
      }
    };

    utterance.onend = () => {
      clearBoundaryTimer();
      if (!activeRef.current) return;
      if (idx + 1 < plan.length) {
        speakSentence(idx + 1);
      } else {
        cancelSpeech();
      }
    };

    utterance.onerror = (event) => {
      clearBoundaryTimer();
      if (event.error === "canceled" || event.error === "interrupted") return;
      cancelSpeech();
    };

    window.speechSynthesis.speak(utterance);
  }

  function handlePlayPause() {
    if (!supported || plan.length === 0) return;

    if (isPlaying && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
      return;
    }

    if (isPlaying && isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      return;
    }

    window.speechSynthesis.cancel();
    activeRef.current = true;
    setIsPlaying(true);
    setIsPaused(false);
    speakSentence(0);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handlePlayPause}
        disabled={!supported || plan.length === 0}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span aria-hidden="true">{isPlaying && !isPaused ? "❚❚" : "▶"}</span>
        <span>
          {!supported
            ? "Audio unavailable"
            : isPlaying && !isPaused
              ? "Pause"
              : isPaused
                ? "Resume"
                : "Play"}
        </span>
      </button>

      {isPlaying && (
        <button
          type="button"
          onClick={cancelSpeech}
          className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2"
        >
          Stop
        </button>
      )}

      <label className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800">
        <span>Speed</span>
        <select
          value={rate}
          onChange={(e) => onRateChange?.(Number(e.target.value))}
          aria-label="Speech speed"
          className="bg-transparent py-1 text-sm font-semibold text-slate-900 focus:outline-none"
        >
          <option value={0.65}>0.65×</option>
          <option value={0.8}>0.8×</option>
          <option value={0.9}>0.9×</option>
          <option value={1}>1.0×</option>
          <option value={1.15}>1.15×</option>
          <option value={1.3}>1.3×</option>
        </select>
      </label>

      {isPlaying && sentenceIndex >= 0 && (
        <span className="text-xs font-medium text-slate-600" aria-live="polite">
          Sentence {sentenceIndex + 1} of {plan.length}
        </span>
      )}
    </div>
  );
}
