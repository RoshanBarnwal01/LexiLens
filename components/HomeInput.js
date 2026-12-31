"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveSessionText } from "@/lib/client/storage";
import { extractTextFromImage, splitIntoParagraphs } from "@/lib/client/ocr";

const SAMPLES = [
  {
    id: "bees",
    label: "Sample: Honeybees",
    title: "How honeybees dance to share directions",
    text: `Honeybees use a remarkable communication method known as the waggle dance to inform their colony about the location of nectar-rich flowers. When a foraging bee discovers a plentiful food source, it returns to the hive and performs an intricate figure-eight pattern on the honeycomb.

The angle of the waggle run relative to gravity indicates the direction of the flowers compared to the position of the sun. Meanwhile, the duration of the buzzing vibrations communicates the approximate distance from the hive, allowing other bees to navigate directly to the destination.`,
  },
  {
    id: "plants",
    label: "Sample: Sunlight and plants",
    title: "How plants turn sunlight into food",
    text: `Photosynthesis is the essential process that green plants utilize to make their own food. Leaves absorb sunlight using a green pigment called chlorophyll, while roots draw water up from the soil and tiny openings gather carbon dioxide from the air.

Inside each leaf cell, light energy helps combine water and air into simple sugars that fuel growth. Consequently, plants release oxygen back into the atmosphere, which people and animals depend on to breathe every single day.`,
  },
];

export default function HomeInput() {
  const router = useRouter();

  // Paste state
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");

  // URL state
  const [websiteUrl, setWebsiteUrl] = useState("");

  // Photo OCR state
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [ocrText, setOcrText] = useState("");
  const [hasOcrResult, setHasOcrResult] = useState(false);

  const [error, setError] = useState(null);

  function handlePasteSubmit(e) {
    e.preventDefault();
    setError(null);
    const paragraphs = splitIntoParagraphs(text);
    if (paragraphs.length === 0) {
      setError("Please paste or type some text first.");
      return;
    }
    saveSessionText({
      title: title.trim() || "Pasted reading",
      paragraphs,
    });
    router.push("/read");
  }

  function handleLoadSample(sample) {
    setError(null);
    setTitle(sample.title);
    setText(sample.text);
  }

  function handleUrlSubmit(e) {
    e.preventDefault();
    setError(null);
    const raw = websiteUrl.trim();
    if (!raw) {
      setError("Please enter a website address.");
      return;
    }
    const stripped = raw.replace(/^https?:\/\//i, "").replace(/^\/+/, "");
    if (!stripped || !stripped.includes(".")) {
      setError("Please enter a valid address, like en.wikipedia.org/wiki/Honeybee");
      return;
    }
    router.push(`/${stripped}`);
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    setError(null);
    setHasOcrResult(false);
    setOcrText("");
    if (!file) {
      setPhotoFile(null);
      setPhotoPreview(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (JPG, PNG, or WebP).");
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function handleScanPhoto() {
    setError(null);
    if (!photoFile) {
      setError("Please choose a photo of a page first.");
      return;
    }

    setIsScanning(true);
    setOcrProgress(0);
    try {
      const result = await extractTextFromImage(photoFile, setOcrProgress);
      if (!result.text) {
        setError("No clear text was found in this photo. Try a brighter, closer picture.");
        return;
      }
      setOcrText(result.text);
      setHasOcrResult(true);
    } catch (err) {
      setError(err?.message || "Could not read text from that photo. Please try again.");
    } finally {
      setIsScanning(false);
    }
  }

  function handleOpenOcrInReader() {
    setError(null);
    const paragraphs = splitIntoParagraphs(ocrText);
    if (paragraphs.length === 0) {
      setError("The scanned text is empty. Edit it or scan another photo.");
      return;
    }
    saveSessionText({
      title: photoFile?.name?.replace(/\.[^.]+$/, "") || "Scanned page",
      paragraphs,
    });
    router.push("/read");
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
        >
          {error}
        </div>
      )}

      {/* Paste text card */}
      <form
        onSubmit={handlePasteSubmit}
        className="space-y-4 rounded-2xl border border-black/10 bg-[#FFFDF7] p-6 shadow-sm sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-900">Paste text</h2>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadSample(sample)}
                className="min-h-[38px] rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-sm font-medium text-sky-900 transition hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="paste-title" className="block text-sm font-medium text-slate-800">
            Title (optional)
          </label>
          <input
            id="paste-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Science notes"
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
          />
        </div>

        <div>
          <label htmlFor="paste-text" className="block text-sm font-medium text-slate-800">
            Your text
          </label>
          <textarea
            id="paste-text"
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste any article, paragraph, or homework text here..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base leading-relaxed text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
          />
        </div>

        <button
          type="submit"
          className="min-h-[50px] w-full rounded-xl bg-sky-800 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-sky-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2"
        >
          Open in reader
        </button>
      </form>

      {/* URL & Photo grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Website URL */}
        <form
          onSubmit={handleUrlSubmit}
          className="flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-[#FFFDF7] p-6 shadow-sm"
        >
          <div className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900">Read a website</h2>
            <p className="text-sm leading-relaxed text-slate-700">
              Enter any article address. We open it without the https:// prefix.
            </p>
            <div>
              <label htmlFor="website-url" className="block text-sm font-medium text-slate-800">
                Website URL
              </label>
              <input
                id="website-url"
                type="text"
                inputMode="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="en.wikipedia.org/wiki/Honeybee"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
              />
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl border border-sky-800 bg-sky-50 px-5 py-2.5 text-base font-semibold text-sky-950 transition hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2"
          >
            Open website
          </button>
        </form>

        {/* Photo OCR */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-[#FFFDF7] p-6 shadow-sm">
          <div className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900">Upload a photo</h2>
            <p className="text-sm leading-relaxed text-slate-700">
              Reads text directly in your browser. Nothing is uploaded.
            </p>
            <div>
              <label htmlFor="photo-input" className="block text-sm font-medium text-slate-800">
                Photo of a page
              </label>
              <input
                id="photo-input"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="mt-1.5 block w-full cursor-pointer rounded-xl border border-dashed border-slate-400 bg-white p-3 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-800 file:px-3.5 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-sky-900"
              />
            </div>

            {photoPreview && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoPreview}
                  alt="Preview of uploaded page"
                  className="max-h-40 w-full object-contain"
                />
              </div>
            )}

            {isScanning && (
              <div className="space-y-1.5 rounded-xl bg-sky-50 p-3">
                <div className="flex justify-between text-sm font-medium text-sky-950">
                  <span>Reading text from photo...</span>
                  <span>{ocrProgress}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-sky-200">
                  <div
                    className="h-full rounded-full bg-sky-800 transition-all"
                    style={{ width: `${ocrProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {!hasOcrResult ? (
            <button
              type="button"
              onClick={handleScanPhoto}
              disabled={isScanning || !photoFile}
              className="min-h-[48px] w-full rounded-xl border border-sky-800 bg-sky-50 px-5 py-2.5 text-base font-semibold text-sky-950 transition hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isScanning ? "Scanning photo..." : "Scan text from photo"}
            </button>
          ) : (
            <div className="space-y-3 border-t border-slate-200 pt-3">
              <label htmlFor="ocr-editable" className="block text-sm font-medium text-slate-800">
                Check or edit the scanned text
              </label>
              <textarea
                id="ocr-editable"
                rows={5}
                value={ocrText}
                onChange={(e) => setOcrText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20"
              />
              <button
                type="button"
                onClick={handleOpenOcrInReader}
                className="min-h-[48px] w-full rounded-xl bg-sky-800 px-5 py-2.5 text-base font-semibold text-white transition hover:bg-sky-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-700"
              >
                Open scanned text in reader
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
