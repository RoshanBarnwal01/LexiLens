"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DEFAULT_SETTINGS,
  FONT_OPTIONS,
  OVERLAY_OPTIONS,
  getReaderStyle,
  readSettings,
  resetSettings,
  saveSettings,
} from "@/lib/client/storage";

export default function SettingsPage() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setSettings(readSettings());
  }, []);

  function updateSetting(key, value) {
    const next = saveSettings({ ...settings, [key]: value });
    setSettings(next);
    setSavedNotice(true);
    window.clearTimeout(window.__lexiSavedTimer);
    window.__lexiSavedTimer = window.setTimeout(() => setSavedNotice(false), 1500);
  }

  function handleReset() {
    const defaults = resetSettings();
    setSettings(defaults);
    setSavedNotice(true);
    window.clearTimeout(window.__lexiSavedTimer);
    window.__lexiSavedTimer = window.setTimeout(() => setSavedNotice(false), 1500);
  }

  const previewStyle = getReaderStyle(settings);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Reading preferences
          </h1>
          <p className="mt-2 text-base text-slate-700">
            Adjust fonts, spacing, color overlay, and reading speed. Changes save automatically in your browser.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
              Saved
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Reset defaults
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <section aria-label="Live preview" className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Live preview
        </p>
        <div
          className="rounded-2xl border border-black/10 p-6 shadow-sm transition-all sm:p-8"
          style={previewStyle}
        >
          <p className="max-w-[65ch]">
            Reading feels calmer when letters have room to breathe and the background has less glare.
            You can change these settings anytime while using the reader.
          </p>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Font selection */}
        <section className="rounded-2xl border border-black/10 bg-white p-6 shadow-sm md:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">Font style</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {FONT_OPTIONS.map((font) => {
              const active = settings.font === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => updateSetting("font", font.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? "border-sky-700 bg-sky-50 ring-2 ring-sky-600/20"
                      : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                  }`}
                >
                  <span
                    className="block text-lg font-semibold text-slate-900"
                    style={{ fontFamily: font.family }}
                  >
                    {font.label}
                  </span>
                  <span className="mt-1 block text-xs text-slate-600">
                    {font.description}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Color overlay */}
        <section className="rounded-2xl border border-black/10 bg-white p-6 shadow-sm md:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">Color overlay</h2>
          <p className="mt-1 text-sm text-slate-600">
            Soft tinted backgrounds can reduce eye strain and contrast glare.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {OVERLAY_OPTIONS.map((opt) => {
              const active = settings.overlay === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSetting("overlay", opt.id)}
                  className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition ${
                    active
                      ? "border-sky-700 ring-2 ring-sky-600/30 bg-sky-50/50"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-10 w-full rounded-lg border border-black/15"
                    style={{ backgroundColor: opt.swatch }}
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Sliders */}
        <section className="space-y-5 rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Text &amp; spacing</h2>

          <div>
            <div className="flex justify-between text-sm font-medium text-slate-800">
              <label htmlFor="font-size">Text size</label>
              <span>{settings.fontSize}px</span>
            </div>
            <input
              id="font-size"
              type="range"
              min={16}
              max={32}
              step={1}
              value={settings.fontSize}
              onChange={(e) => updateSetting("fontSize", Number(e.target.value))}
              className="mt-2 w-full accent-sky-700"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm font-medium text-slate-800">
              <label htmlFor="line-height">Line spacing</label>
              <span>{settings.lineHeight.toFixed(1)}×</span>
            </div>
            <input
              id="line-height"
              type="range"
              min={1.4}
              max={2.6}
              step={0.1}
              value={settings.lineHeight}
              onChange={(e) => updateSetting("lineHeight", Number(e.target.value))}
              className="mt-2 w-full accent-sky-700"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm font-medium text-slate-800">
              <label htmlFor="letter-spacing">Letter spacing</label>
              <span>{settings.letterSpacing.toFixed(2)}em</span>
            </div>
            <input
              id="letter-spacing"
              type="range"
              min={0}
              max={0.2}
              step={0.01}
              value={settings.letterSpacing}
              onChange={(e) => updateSetting("letterSpacing", Number(e.target.value))}
              className="mt-2 w-full accent-sky-700"
            />
          </div>
        </section>

        {/* Reading defaults */}
        <section className="space-y-5 rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Audio &amp; simplifying</h2>

          <div>
            <div className="flex justify-between text-sm font-medium text-slate-800">
              <label htmlFor="speech-rate">Read aloud speed</label>
              <span>{settings.rate.toFixed(2)}×</span>
            </div>
            <input
              id="speech-rate"
              type="range"
              min={0.5}
              max={1.6}
              step={0.05}
              value={settings.rate}
              onChange={(e) => updateSetting("rate", Number(e.target.value))}
              className="mt-2 w-full accent-sky-700"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-slate-800">Default simplification level</p>
            <div className="grid grid-cols-2 gap-2">
              {["easy", "medium"].map((lvl) => {
                const active = settings.level === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => updateSetting("level", lvl)}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-semibold capitalize transition ${
                      active
                        ? "border-sky-700 bg-sky-50 text-sky-950"
                        : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {lvl} wording
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      <div className="mt-8 flex justify-end">
        <Link
          href="/read"
          className="rounded-xl bg-sky-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-800"
        >
          Back to Reader →
        </Link>
      </div>
    </div>
  );
}
