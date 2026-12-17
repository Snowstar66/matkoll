import type { WordLanguage } from "../domain/words";

// A word read aloud with the phone's own voice (the Web Speech API): nothing is sent anywhere. Where the browser has no
// speech, there is no button.

const voiceTags: Record<WordLanguage, string> = { en: "en-GB", es: "es-ES", de: "de-DE", fr: "fr-FR" };

export const speechAvailable = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

/** Reads `text` aloud in `language`; whatever was being read is stopped first. */
export function speak(text: string, language: WordLanguage) {
  if (!speechAvailable()) return;
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceTags[language];
    utterance.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  } catch {
    // A voice that cannot start is no loss: the word is on the screen.
  }
}
