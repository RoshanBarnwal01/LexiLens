export const USE_MOCKS = true;

export const MAX_SIMPLIFY_CHARS = 2000;
export const MAX_QUIZ_CHARS = 6000;
export const MAX_KNOWN_WORDS = 50;

export class ApiError extends Error {
  constructor(message, { status = 500, code = "UNKNOWN_ERROR" } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function parseErrorResponse(response) {
  let code = `HTTP_${response.status}`;
  let message = `Request failed (${response.status}). Please try again.`;
  try {
    const data = await response.json();
    if (data && data.error) {
      if (typeof data.error.code === "string") code = data.error.code;
      if (typeof data.error.message === "string") message = data.error.message;
    }
  } catch {
    // Keep fallback message
  }
  return new ApiError(message, { status: response.status, code });
}

const EASY_REPLACEMENTS = [
  [/\bremarkable\b/gi, "amazing"],
  [/\bcommunication\b/gi, "sharing"],
  [/\bmethod\b/gi, "way"],
  [/\binform\b/gi, "tell"],
  [/\blocation\b/gi, "spot"],
  [/\bdiscovers\b/gi, "finds"],
  [/\bplentiful\b/gi, "big"],
  [/\bintricate\b/gi, "careful"],
  [/\brelative to\b/gi, "based on"],
  [/\bindicates\b/gi, "shows"],
  [/\bcompared to\b/gi, "next to"],
  [/\bmeanwhile\b/gi, "at the same time"],
  [/\bduration\b/gi, "length"],
  [/\bcommunicates\b/gi, "tells"],
  [/\bapproximate\b/gi, "rough"],
  [/\bdestination\b/gi, "place"],
  [/\bnavigate\b/gi, "fly"],
  [/\bphotosynthesis\b/gi, "sunlight food-making"],
  [/\bessential\b/gi, "key"],
  [/\bconsequently\b/gi, "so"],
  [/\bnevertheless\b/gi, "still"],
  [/\bapproximately\b/gi, "about"],
  [/\bcomprehension\b/gi, "understanding"],
  [/\butilize\b/gi, "use"],
];

function mockSimplify({ text, level, knownWords }) {
  let simplified = text;
  const pairs = level === "easy" ? EASY_REPLACEMENTS : EASY_REPLACEMENTS.slice(0, 10);
  for (const [pattern, replacement] of pairs) {
    simplified = simplified.replace(pattern, replacement);
  }

  // Extract longer/harder words + any saved knownWords present in the text
  const tokens = simplified
    .replace(/[^a-zA-Z0-9\s'-]/g, " ")
    .split(/\s+/)
    .map((w) => w.toLowerCase().trim())
    .filter((w) => w.length >= 4);

  const knownSet = new Set((knownWords || []).map((w) => String(w).toLowerCase()));
  const hardSet = new Set();
  for (const word of tokens) {
    if (knownSet.has(word) || word.length >= 9) {
      hardSet.add(word);
    }
  }

  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve({
        simplifiedText: simplified,
        hardWords: Array.from(hardSet).slice(0, 20),
        source: "fallback",
      });
    }, 320);
  });
}

function mockQuiz(text) {
  const firstSentence =
    String(text || "")
      .split(/(?<=[.!?])\s+/)
      .find((s) => s.trim().length > 20) || "This passage shares helpful information.";

  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve({
        questions: [
          {
            question: "What is the main idea of what you just read?",
            options: [
              firstSentence.slice(0, 90),
              "A recipe for baking bread",
              "Instructions for repairing a bicycle",
              "A weather report for next year",
            ],
            answerIndex: 0,
          },
          {
            question: "Which tool helps when a word feels tricky in LexiLens?",
            options: [
              "Tap the word to hear it and see its syllables",
              "Close the browser tab immediately",
              "Turn off all text spacing",
              "Make the text smaller",
            ],
            answerIndex: 0,
          },
          {
            question: "Where are your saved hard words stored?",
            options: [
              "Only in your browser",
              "On a public website",
              "In a printed book",
              "They are never saved",
            ],
            answerIndex: 0,
          },
        ],
      });
    }, 350);
  });
}

export async function simplifyText({ text, level = "easy", knownWords = [] }) {
  const trimmed = String(text || "").trim().slice(0, MAX_SIMPLIFY_CHARS);
  if (!trimmed) {
    throw new ApiError("There is no text to simplify.", {
      status: 400,
      code: "EMPTY_TEXT",
    });
  }

  const safeKnownWords = Array.isArray(knownWords)
    ? knownWords.slice(0, MAX_KNOWN_WORDS)
    : [];

  if (USE_MOCKS) {
    return mockSimplify({
      text: trimmed,
      level: level === "medium" ? "medium" : "easy",
      knownWords: safeKnownWords,
    });
  }

  const response = await fetch("/api/simplify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: trimmed,
      level: level === "medium" ? "medium" : "easy",
      knownWords: safeKnownWords,
    }),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  return {
    simplifiedText: typeof data.simplifiedText === "string" ? data.simplifiedText : trimmed,
    hardWords: Array.isArray(data.hardWords) ? data.hardWords : [],
    source: data.source === "gemini" ? "gemini" : "fallback",
  };
}

export async function generateQuiz(text) {
  const trimmed = String(text || "").trim().slice(0, MAX_QUIZ_CHARS);
  if (!trimmed) {
    throw new ApiError("There is no text to build a quiz from.", {
      status: 400,
      code: "EMPTY_TEXT",
    });
  }

  if (USE_MOCKS) {
    return mockQuiz(trimmed);
  }

  const response = await fetch("/api/quiz", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: trimmed }),
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = await response.json();
  return {
    questions: Array.isArray(data.questions) ? data.questions : [],
  };
}

export function splitParagraphForApi(paragraph, maxChars = MAX_SIMPLIFY_CHARS) {
  const text = String(paragraph || "").trim();
  if (!text) return [];
  if (text.length <= maxChars) return [text];

  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
  const chunks = [];
  let current = "";

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      if (sentence.length <= maxChars) {
        current = sentence;
      } else {
        chunks.push(sentence.slice(0, maxChars));
        current = "";
      }
    }
  }

  if (current) chunks.push(current);
  return chunks;
}
