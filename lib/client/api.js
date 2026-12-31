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
    // Keep fallback error message
  }
  return new ApiError(message, { status: response.status, code });
}

export async function simplifyText({ text, level = "easy", knownWords = [] }) {
  const trimmed = String(text || "").trim().slice(0, MAX_SIMPLIFY_CHARS);
  if (!trimmed) {
    throw new ApiError("There is no text to simplify.", {
      status: 400,
      code: "EMPTY_TEXT",
    });
  }

  const response = await fetch("/api/simplify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: trimmed,
      level: level === "medium" ? "medium" : "easy",
      knownWords: Array.isArray(knownWords) ? knownWords.slice(0, MAX_KNOWN_WORDS) : [],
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

export function chunkParagraphs(paragraphs, maxChars = MAX_SIMPLIFY_CHARS) {
  const chunks = [];
  let current = "";

  for (const raw of paragraphs) {
    const p = String(raw || "").trim();
    if (!p) continue;
    const candidate = current ? `${current}\n\n${p}` : p;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      if (p.length <= maxChars) {
        current = p;
      } else {
        chunks.push(p.slice(0, maxChars));
        current = "";
      }
    }
  }

  if (current) chunks.push(current);
  return chunks;
}
