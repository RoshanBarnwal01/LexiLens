"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SettingsControls from "@/components/SettingsControls";
import {
  DEFAULT_SETTINGS,
  getReaderStyle,
  getSettingsCssVars,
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

  const cssVars = getSettingsCssVars(settings);
  const previewStyle = getReaderStyle(settings);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-[60ch]">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Reading settings
          </h1>
          <p className="mt-2 text-base text-slate-700">
            Changes apply across the reader and stay saved in your browser.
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
            className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
          >
            Reset defaults
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <section aria-label="Live preview" className="mb-8" style={cssVars}>
        <p className="mb-2 text-sm font-medium text-slate-700">Live preview</p>
        <div
          className="rounded-2xl border border-black/10 p-6 shadow-sm transition-all sm:p-8"
          style={previewStyle}
        >
          <p className="max-w-[65ch] text-left">
            Reading feels calmer when letters have room to breathe and the background has less glare.
            You can also change these settings inside the reader.
          </p>
        </div>
      </section>

      <div className="rounded-2xl border border-black/10 bg-[#FFFDF7] p-6 shadow-sm sm:p-8">
        <SettingsControls settings={settings} onChange={updateSetting} />
      </div>

      <div className="mt-8 flex justify-end">
        <Link
          href="/read"
          className="inline-flex min-h-[48px] items-center rounded-xl bg-sky-800 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
        >
          Back to reader →
        </Link>
      </div>
    </div>
  );
}
