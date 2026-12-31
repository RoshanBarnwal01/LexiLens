"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveSessionText } from "@/lib/client/storage";
import { extractTextFromImage, splitIntoParagraphs } from "@/lib/client/ocr";

const SAMPLE_TITLE = "How Honeybees Dance to Share Directions";
const SAMPLE_TEXT = `Honeybees use a remarkable communication method known as the waggle dance to inform their colony about the location of nectar-rich flowers. When a foraging bee discovers a plentiful food source, it returns to the hive and performs an intricate figure-eight pattern on the honeycomb.

The angle of the waggle run relative to gravity indicates the direction of the flowers compared to the position of the sun. Meanwhile, the duration of the buzzing vibrations communicates the approximate distance from the hive, allowing other bees to navigate directly to the destination.`;

const TABS = [
  { id: "paste", label: "Paste text" },
  { id: "url", label: "Website link" },
  { id: "photo", label: "Photo of a page" },
];

export default function HomeInput() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("paste");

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

  const [error, setError] = useState(null);

  function handlePasteSubmit(e) {
    e.preventDefault();
    setError(null);
    const paragraphs = splitIntoParagraphs(text);
    if (paragraphs.length === 0) {
      setError("Please paste or type some text to read.");
      return;
    }
    saveSessionText({
      title: title.trim() || "Pasted Reading",
      paragraphs,
    });
    router.push("/read");
  }

  function handleLoadSample() {
    setError(null);
    setActiveTab("paste");
    setTitle(SAMPLE_TITLE);
    setText(SAMPLE_TEXT);
  }

  function handleUrlSubmit(e) {
    e.preventDefault();
    setError(null);
    const raw = websiteUrl.trim();
    if (!raw) {
      setError("Please enter a website address.");
      return;
    }
    let normalized = raw;
    if (!/^https?:\/\//i.test(normalized)) {
      normalized = `https://${normalized}`;
    }
    try {
      const parsed = new URL(normalized);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("Only http and https links are supported.");
      }
      router.push(`/${encodeURIComponent(parsed.toString())}`);
    } catch {
      setError("That does not look like a valid website link. Example: en.wikipedia.org/wiki/Solar_System");
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    setError(null);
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

  async function handlePhotoSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!photoFile) {
      setError("Please choose a photo of a page first.");
      return;
    }

    setIsScanning(true);
    setOcrProgress(0);
    try {
      const result = await extractTextFromImage(photoFile, setOcrProgress);
      if (!result.paragraphs.length) {
        setError("No clear text was found in this photo. Try a brighter, closer picture.");
        return;
      }
      saveSessionText({
        title: photoFile.name.replace(/\.[^.]+$/, "") || "Scanned Page",
        paragraphs: result.paragraphs,
      });
      router.push("/read");
    } catch (err) {
      setError(err.message || "Could not read text from that photo. Please try again.");
    } finally {
      setIsScanning(false);
    }
  }

  return (
    <div className="rounded-3xl border border-black/10 bg-white p-5 shadow-md sm:p-8">
      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Choose how to add text"
        className="mb-6 flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5"
      >
        {TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveTab(tab.id);
                setError(null);
              }}
              className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                isSelected
                  ? "bg-white text-sky-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          {error}
        </div>
      )}

      {/* Paste tab */}
      {activeTab === "paste" && (
        <form onSubmit={handlePasteSubmit} className="space-y-4">
          <div>
            <label htmlFor="paste-title" className="block text-sm font-semibold text-slate-800">
              Title <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="paste-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Science chapter notes"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-base text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="paste-text" className="block text-sm font-semibold text-slate-800">
                Text to read
              </label>
              <button
                type="button"
                onClick={handleLoadSample}
                className="text-xs font-semibold text-sky-800 hover:underline"
              >
                Try a sample passage
              </button>
            </div>
            <textarea
              id="paste-text"
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste any paragraph, article, or homework text here..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-base leading-relaxed text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-sky-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-sky-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
          >
            Open in Reader →
          </button>
        </form>
      )}

      {/* URL tab */}
      {activeTab === "url" && (
        <form onSubmit={handleUrlSubmit} className="space-y-4">
          <div>
            <label htmlFor="website-url" className="block text-sm font-semibold text-slate-800">
              Website address
            </label>
            <input
              id="website-url"
              type="text"
              inputMode="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://en.wikipedia.org/wiki/Honeybee"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-base text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
            <p className="mt-2 text-sm text-slate-600">
              Tip: You can also type any web address directly after this site&apos;s URL.
            </p>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-sky-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-sky-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
          >
            Read Website →
          </button>
        </form>
      )}

      {/* Photo OCR tab */}
      {activeTab === "photo" && (
        <form onSubmit={handlePhotoSubmit} className="space-y-4">
          <div>
            <label htmlFor="photo-input" className="block text-sm font-semibold text-slate-800">
              Upload a photo of a page
            </label>
            <input
              id="photo-input"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="mt-2 block w-full cursor-pointer rounded-xl border border-dashed border-slate-400 bg-slate-50 p-5 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-sky-700 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-sky-800"
            />
            <p className="mt-2 text-sm text-slate-600">
              Text is read directly on your device using OCR — your photo is never uploaded.
            </p>
          </div>

          {photoPreview && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoPreview}
                alt="Selected page preview"
                className="max-h-64 w-full object-contain"
              />
            </div>
          )}

          {isScanning && (
            <div className="space-y-2 rounded-xl bg-sky-50 p-4">
              <div className="flex justify-between text-sm font-medium text-sky-900">
                <span>Reading text from photo...</span>
                <span>{ocrProgress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-sky-200">
                <div
                  className="h-full rounded-full bg-sky-700 transition-all"
                  style={{ width: `${ocrProgress}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isScanning || !photoFile}
            className="w-full rounded-xl bg-sky-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isScanning ? "Scanning photo..." : "Scan & Open in Reader →"}
          </button>
        </form>
      )}
    </div>
  );
}
