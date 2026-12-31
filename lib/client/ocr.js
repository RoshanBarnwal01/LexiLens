export function splitIntoParagraphs(text) {
  return String(text || "")
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n+/)
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

export async function extractTextFromImage(file, onProgress) {
  if (!file) {
    throw new Error("Please choose an image file first.");
  }

  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    logger: (message) => {
      if (message.status === "recognizing text" && typeof message.progress === "number") {
        onProgress?.(Math.round(message.progress * 100));
      }
    },
  });

  try {
    const result = await worker.recognize(file);
    const text = result?.data?.text ? result.data.text.trim() : "";
    return {
      text,
      paragraphs: splitIntoParagraphs(text),
    };
  } finally {
    await worker.terminate();
  }
}
