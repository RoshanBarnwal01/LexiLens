export const SETTINGS_KEY = "lexi:settings";
export const HARD_WORDS_KEY = "lexi:hardWords";
export const TEXT_KEY = "lexi:text";

export const DEFAULT_SETTINGS = {
  font: "lexend",
  fontSize: 20,
  lineHeight: 1.9,
  letterSpacing: 0.06,
  overlay: "cream",
  rate: 0.9,
  level: "easy",
};

export const FONT_OPTIONS = [
  {
    id: "lexend",
    label: "Lexend",
    description: "Designed for easier reading speed and focus",
    family: 'var(--font-lexend), "Lexend", system-ui, sans-serif',
  },
  {
    id: "atkinson",
    label: "Atkinson Hyperlegible",
    description: "Distinct letter shapes reduce confusion (b/d, p/q)",
    family: 'var(--font-atkinson), "Atkinson Hyperlegible", system-ui, sans-serif',
  },
  {
    id: "system",
    label: "System Sans",
    description: "Clean sans-serif built into your device",
    family: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
];

export const OVERLAY_OPTIONS = [
  {
    id: "none",
    label: "Clean White",
    bg: "#FFFFFF",
    surface: "#F8FAFC",
    text: "#18181B",
    swatch: "#FFFFFF",
  },
  {
    id: "cream",
    label: "Warm Cream",
    bg: "#FDF6E3",
    surface: "#F5EBD0",
    text: "#22201B",
    swatch: "#FDF6E3",
  },
  {
    id: "blue",
    label: "Soft Blue",
    bg: "#EDF5FD",
    surface: "#DFECFA",
    text: "#17212B",
    swatch: "#EDF5FD",
  },
  {
    id: "green",
    label: "Soft Mint",
    bg: "#EEF7F1",
    surface: "#DFEFE4",
    text: "#17251D",
    swatch: "#EEF7F1",
  },
  {
    id: "peach",
    label: "Soft Peach",
    bg: "#FDF1EB",
    surface: "#F7E2D7",
    text: "#261B16",
    swatch: "#FDF1EB",
  },
  {
    id: "lavender",
    label: "Soft Lavender",
    bg: "#F3F0FA",
    surface: "#E6E0F5",
    text: "#1E1A29",
    swatch: "#F3F0FA",
  },
];

function isBrowser() {
  return typeof window !== "undefined";
}

export function getOverlayTheme(overlayId) {
  return OVERLAY_OPTIONS.find((opt) => opt.id === overlayId) || OVERLAY_OPTIONS[1];
}

export function getFontOption(fontId) {
  return FONT_OPTIONS.find((opt) => opt.id === fontId) || FONT_OPTIONS[0];
}

export function readSettings() {
  if (!isBrowser()) return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      fontSize: clampNumber(parsed.fontSize, 16, 32, DEFAULT_SETTINGS.fontSize),
      lineHeight: clampNumber(parsed.lineHeight, 1.4, 2.6, DEFAULT_SETTINGS.lineHeight),
      letterSpacing: clampNumber(parsed.letterSpacing, 0, 0.2, DEFAULT_SETTINGS.letterSpacing),
      rate: clampNumber(parsed.rate, 0.5, 1.6, DEFAULT_SETTINGS.rate),
      level: parsed.level === "medium" ? "medium" : "easy",
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(next) {
  if (!isBrowser()) return next;
  const merged = { ...DEFAULT_SETTINGS, ...next };
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent("lexi:settings-change", { detail: merged }));
  } catch {
    // Ignore storage quota errors
  }
  return merged;
}

export function resetSettings() {
  return saveSettings(DEFAULT_SETTINGS);
}

export function readHardWords() {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(HARD_WORDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed;
  } catch {
    return {};
  }
}

export function saveHardWords(map) {
  if (!isBrowser()) return map;
  try {
    window.localStorage.setItem(HARD_WORDS_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent("lexi:hard-words-change", { detail: map }));
  } catch {
    // Ignore storage quota errors
  }
  return map;
}

export function normalizeWord(word) {
  return String(word || "")
    .toLowerCase()
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "")
    .trim();
}

export function markWordHard(word) {
  const clean = normalizeWord(word);
  if (!clean) return readHardWords();
  const current = readHardWords();
  current[clean] = (Number(current[clean]) || 0) + 1;
  return saveHardWords(current);
}

export function removeHardWord(word) {
  const clean = normalizeWord(word);
  const current = readHardWords();
  delete current[clean];
  return saveHardWords(current);
}

export function clearHardWords() {
  return saveHardWords({});
}

export function getKnownHardWordsList(limit = 50) {
  const map = readHardWords();
  return Object.entries(map)
    .sort((a, b) => (b[1] || 0) - (a[1] || 0))
    .slice(0, limit)
    .map(([word]) => word);
}

export function readSessionText() {
  if (!isBrowser()) return null;
  try {
    const raw = window.sessionStorage.getItem(TEXT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.paragraphs)) return null;
    return {
      title: typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim() : "Your Reading",
      paragraphs: parsed.paragraphs.filter((p) => typeof p === "string" && p.trim().length > 0),
    };
  } catch {
    return null;
  }
}

export function saveSessionText({ title, paragraphs }) {
  if (!isBrowser()) return;
  const payload = {
    title: typeof title === "string" && title.trim() ? title.trim() : "Your Reading",
    paragraphs: (Array.isArray(paragraphs) ? paragraphs : [])
      .map((p) => String(p).trim())
      .filter(Boolean),
  };
  try {
    window.sessionStorage.setItem(TEXT_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSessionText() {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.removeItem(TEXT_KEY);
  } catch {
    // Ignore
  }
}

export function getReaderStyle(settings) {
  const font = getFontOption(settings.font);
  const overlay = getOverlayTheme(settings.overlay);
  return {
    fontFamily: font.family,
    fontSize: `${settings.fontSize}px`,
    lineHeight: settings.lineHeight,
    letterSpacing: `${settings.letterSpacing}em`,
    backgroundColor: overlay.bg,
    color: overlay.text,
  };
}

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}
