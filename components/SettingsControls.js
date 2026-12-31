"use client";

import { FONT_OPTIONS, OVERLAY_OPTIONS } from "@/lib/client/storage";

export default function SettingsControls({
  settings,
  onChange,
  compact = false,
}) {
  return (
    <div className={compact ? "space-y-5" : "space-y-6"}>
      {/* Font */}
      <section>
        <h3 className="text-sm font-semibold text-slate-900">Font</h3>
        <div className={`mt-2 grid gap-2 ${compact ? "grid-cols-1" : "sm:grid-cols-3"}`}>
          {FONT_OPTIONS.map((font) => {
            const active = settings.font === font.id;
            return (
              <button
                key={font.id}
                type="button"
                onClick={() => onChange("font", font.id)}
                className={`rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 ${
                  active
                    ? "border-sky-700 bg-sky-50 ring-2 ring-sky-600/20"
                    : "border-slate-300 bg-white hover:bg-slate-50"
                }`}
              >
                <span
                  className="block text-base font-semibold text-slate-900"
                  style={{ fontFamily: font.family }}
                >
                  {font.label}
                </span>
                {!compact && (
                  <span className="mt-1 block text-xs text-slate-600">
                    {font.description}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Background tint */}
      <section>
        <h3 className="text-sm font-semibold text-slate-900">Background tint</h3>
        <div className={`mt-2 grid gap-2 ${compact ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-3 md:grid-cols-6"}`}>
          {OVERLAY_OPTIONS.map((opt) => {
            const active = settings.overlay === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange("overlay", opt.id)}
                className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 ${
                  active
                    ? "border-sky-700 bg-sky-50 ring-2 ring-sky-600/20"
                    : "border-slate-300 bg-white hover:bg-slate-50"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-8 w-full rounded-lg border border-black/15"
                  style={{ backgroundColor: opt.swatch }}
                />
                <span className="text-xs font-medium text-slate-800">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Sliders */}
      <section className="space-y-4">
        <div>
          <div className="flex justify-between text-sm font-medium text-slate-800">
            <label htmlFor={compact ? "panel-font-size" : "font-size"}>Text size</label>
            <span>{settings.fontSize}px</span>
          </div>
          <input
            id={compact ? "panel-font-size" : "font-size"}
            type="range"
            min={16}
            max={32}
            step={1}
            value={settings.fontSize}
            onChange={(e) => onChange("fontSize", Number(e.target.value))}
            className="mt-1.5 w-full accent-sky-700"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm font-medium text-slate-800">
            <label htmlFor={compact ? "panel-line-height" : "line-height"}>Line height</label>
            <span>{Number(settings.lineHeight).toFixed(1)}×</span>
          </div>
          <input
            id={compact ? "panel-line-height" : "line-height"}
            type="range"
            min={1.4}
            max={2.6}
            step={0.1}
            value={settings.lineHeight}
            onChange={(e) => onChange("lineHeight", Number(e.target.value))}
            className="mt-1.5 w-full accent-sky-700"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm font-medium text-slate-800">
            <label htmlFor={compact ? "panel-letter-spacing" : "letter-spacing"}>Letter spacing</label>
            <span>{Number(settings.letterSpacing).toFixed(2)}em</span>
          </div>
          <input
            id={compact ? "panel-letter-spacing" : "letter-spacing"}
            type="range"
            min={0}
            max={0.2}
            step={0.01}
            value={settings.letterSpacing}
            onChange={(e) => onChange("letterSpacing", Number(e.target.value))}
            className="mt-1.5 w-full accent-sky-700"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm font-medium text-slate-800">
            <label htmlFor={compact ? "panel-speech-rate" : "speech-rate"}>Speech rate</label>
            <span>{Number(settings.rate).toFixed(2)}×</span>
          </div>
          <input
            id={compact ? "panel-speech-rate" : "speech-rate"}
            type="range"
            min={0.5}
            max={1.6}
            step={0.05}
            value={settings.rate}
            onChange={(e) => onChange("rate", Number(e.target.value))}
            className="mt-1.5 w-full accent-sky-700"
          />
        </div>
      </section>
    </div>
  );
}
