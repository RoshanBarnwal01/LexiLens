"use client";

import Link from "next/link";

export default function ReaderControls({
  isSimplified,
  isSimplifying,
  level,
  onLevelChange,
  onSimplify,
  onToggleView,
  hasSimplified,
  speechSupported,
  isSpeaking,
  isPaused,
  onSpeakToggle,
  onSpeakStop,
  rate,
  onRateChange,
  focusMode,
  onToggleFocusMode,
  showSyllables,
  onToggleSyllables,
}) {
  return (
    <div
      role="toolbar"
      aria-label="Reading controls"
      className="flex flex-wrap items-center gap-2 rounded-2xl border border-black/10 bg-white/85 p-3 shadow-sm backdrop-blur"
    >
      {/* Read aloud controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onSpeakToggle}
          disabled={!speechSupported}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">
            {isSpeaking && !isPaused ? "❚❚" : "▶"}
          </span>
          <span>
            {!speechSupported
              ? "Audio N/A"
              : isSpeaking && !isPaused
                ? "Pause"
                : isPaused
                  ? "Resume"
                  : "Read aloud"}
          </span>
        </button>

        {isSpeaking && (
          <button
            type="button"
            onClick={onSpeakStop}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            aria-label="Stop reading aloud"
          >
            Stop
          </button>
        )}

        <label className="ml-1 hidden items-center gap-1.5 text-xs font-medium text-slate-600 sm:flex">
          <span>Speed</span>
          <select
            value={rate}
            onChange={(e) => onRateChange(Number(e.target.value))}
            aria-label="Reading speed"
            className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-sky-600 focus:outline-none"
          >
            <option value={0.65}>0.65x</option>
            <option value={0.8}>0.8x</option>
            <option value={0.9}>0.9x</option>
            <option value={1}>1.0x</option>
            <option value={1.15}>1.15x</option>
            <option value={1.3}>1.3x</option>
          </select>
        </label>
      </div>

      <span className="hidden h-6 w-px bg-black/10 md:inline-block" aria-hidden="true" />

      {/* Simplify controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <select
          value={level}
          onChange={(e) => onLevelChange(e.target.value)}
          aria-label="Simplification level"
          className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm font-medium text-slate-800 focus:border-sky-600 focus:outline-none"
        >
          <option value="easy">Easy wording</option>
          <option value="medium">Medium wording</option>
        </select>

        <button
          type="button"
          onClick={onSimplify}
          disabled={isSimplifying}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-700 bg-sky-50 px-3.5 py-2 text-sm font-medium text-sky-900 transition hover:bg-sky-100 disabled:cursor-wait disabled:opacity-60"
        >
          {isSimplifying ? "Simplifying..." : hasSimplified ? "Re-simplify" : "Simplify"}
        </button>

        {hasSimplified && (
          <button
            type="button"
            onClick={onToggleView}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100"
          >
            {isSimplified ? "Show original" : "Show simplified"}
          </button>
        )}
      </div>

      <span className="hidden h-6 w-px bg-black/10 md:inline-block" aria-hidden="true" />

      {/* Reading aids */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleFocusMode}
          aria-pressed={focusMode}
          className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
            focusMode
              ? "border-amber-600 bg-amber-100 text-amber-950"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          Focus mode
        </button>

        <button
          type="button"
          onClick={onToggleSyllables}
          aria-pressed={showSyllables}
          className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
            showSyllables
              ? "border-emerald-700 bg-emerald-100 text-emerald-950"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          Syllables
        </button>

        <Link
          href="/settings"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
        >
          Display
        </Link>
      </div>
    </div>
  );
}
