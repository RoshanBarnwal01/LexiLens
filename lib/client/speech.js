export function isSpeechSupported() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

export function tokenizeText(text) {
  const tokens = [];
  const regex = /\S+/g;
  let match;
  let index = 0;

  while ((match = regex.exec(text)) !== null) {
    tokens.push({
      word: match[0],
      start: match.index,
      end: match.index + match[0].length,
      index,
    });
    index += 1;
  }

  return tokens;
}

export function findWordIndexAtChar(tokens, charIndex) {
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (charIndex >= token.start && charIndex < token.end) {
      return token.index;
    }
    if (charIndex < token.start) {
      return Math.max(0, token.index - 1);
    }
  }
  return tokens.length > 0 ? tokens.length - 1 : -1;
}

export function createSpeechController() {
  let activeUtterance = null;

  function stop() {
    if (!isSpeechSupported()) return;
    window.speechSynthesis.cancel();
    activeUtterance = null;
  }

  function pause() {
    if (!isSpeechSupported()) return;
    window.speechSynthesis.pause();
  }

  function resume() {
    if (!isSpeechSupported()) return;
    window.speechSynthesis.resume();
  }

  function speak(text, { rate = 0.9, onBoundary, onEnd, onError } = {}) {
    if (!isSpeechSupported()) {
      onError?.(new Error("Read aloud is not supported in this browser."));
      return;
    }

    stop();

    const tokens = tokenizeText(text);
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.rate = Math.min(1.6, Math.max(0.5, Number(rate) || 0.9));
    utterance.lang = "en-US";

    utterance.onboundary = (event) => {
      if (event.name === "word" || typeof event.charIndex === "number") {
        const wordIndex = findWordIndexAtChar(tokens, event.charIndex);
        onBoundary?.(wordIndex, event.charIndex);
      }
    };

    utterance.onend = () => {
      activeUtterance = null;
      onEnd?.();
    };

    utterance.onerror = (event) => {
      activeUtterance = null;
      if (event.error === "canceled" || event.error === "interrupted") return;
      onError?.(new Error(event.error || "Could not read this text aloud."));
    };

    activeUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  function speakWord(word, { rate = 0.85 } = {}) {
    if (!isSpeechSupported() || !word) return;
    stop();
    const utterance = new window.SpeechSynthesisUtterance(word);
    utterance.rate = Math.min(1.4, Math.max(0.5, Number(rate) || 0.85));
    utterance.lang = "en-US";
    window.speechSynthesis.speak(utterance);
  }

  return { speak, speakWord, pause, resume, stop };
}
