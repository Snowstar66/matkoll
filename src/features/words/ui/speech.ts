import { languageLabels, type WordLanguage } from "../domain/words";

// A word read aloud with the phone's own voice (the Web Speech API): nothing is sent anywhere. Where the browser has no
// speech, there is no button. What goes wrong in practice, and is met here: the list of voices is empty until the browser
// has loaded it (so it is asked for early and again when it changes), a voice for the language may not be installed
// (said on the screen, instead of silence), `cancel()` straight before `speak()` makes Chrome say nothing (a short wait),
// a speech left paused is resumed, and an utterance nobody holds on to can be dropped by Chrome (it is kept).

const voiceTags: Record<WordLanguage, string> = { en: "en-GB", es: "es-ES", de: "de-DE", fr: "fr-FR" };

export const speechAvailable = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

/** The voice for `language`: the one for the exact region if there is one, else any voice of the language. `null` when none is installed. */
export function pickVoice(voices: readonly Pick<SpeechSynthesisVoice, "lang" | "name">[], language: WordLanguage): (typeof voices)[number] | null {
  const norm = (tag: string) => tag.replace("_", "-").toLowerCase();
  const exact = voices.find((voice) => norm(voice.lang) === norm(voiceTags[language]));
  return exact ?? voices.find((voice) => norm(voice.lang).startsWith(`${language}-`) || norm(voice.lang) === language) ?? null;
}

// What the person is told when the reading did not start. Shared, so one note on the screen serves every button.
let problem: string | null = null;
const listeners = new Set<() => void>();
function setProblem(next: string | null) {
  if (problem === next) return;
  problem = next;
  for (const listener of listeners) listener();
}
export const subscribeSpeechProblem = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const speechProblem = () => problem;
export const clearSpeechProblem = () => setProblem(null);

let held: SpeechSynthesisUtterance | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Asks the browser for its voices now, so they are there when a word is tapped; and again when the list changes. */
export function warmVoices(): () => void {
  if (!speechAvailable()) return () => {};
  const synth = window.speechSynthesis;
  const ask = () => void synth.getVoices();
  ask();
  synth.addEventListener?.("voiceschanged", ask);
  return () => synth.removeEventListener?.("voiceschanged", ask);
}

/** An iPhone or iPad: its speech is silenced by the ringer switch, and picks its own voice best. */
export const isIos = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

/** The reading, said in words after a tap: which voice, whether it began and how long it took. For finding out why nothing is heard. */
let status: string | null = null;
export const speechStatus = () => status;
function setStatus(next: string | null) {
  status = next;
  for (const listener of listeners) listener();
}

/**
 * A silent sound kept playing while a word is read. On an iPhone the voice follows the ringer switch (silent: nothing is
 * heard, with no error), but a page that is playing sound is on the media channel, which does not: so a silent clip is
 * started by the tap, loops while the voice speaks, and is stopped after. Made once from a few bytes, nothing is fetched.
 */
let keepAlive: HTMLAudioElement | null = null;
function silentWav(): string {
  const samples = 800;
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => [...value].forEach((char, index) => bytes.set([char.charCodeAt(0)], at + index));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, samples, true);
  // 8-bit samples are unsigned: 128 is silence.
  bytes.fill(128, 44);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:audio/wav;base64,${btoa(binary)}`;
}
function startKeepAlive() {
  try {
    keepAlive ??= Object.assign(new Audio(silentWav()), { loop: true, volume: 0.01 });
    void keepAlive.play().catch(() => undefined);
  } catch {
    // No audio element: the voice is tried on its own.
  }
}
function stopKeepAlive() {
  try {
    keepAlive?.pause();
  } catch {
    // Nothing to stop.
  }
}

/** How long a reading may take to start before it is called silent. */
export const startWaitMs = 2000;
let watchdog: ReturnType<typeof setTimeout> | undefined;

/**
 * Reads `text` aloud in `language`; whatever was being read is stopped first. Says so (speechProblem) when it cannot. A
 * reading that has not started after startWaitMs (some phones accept a voice and say nothing) is tried once more with
 * the language only and no chosen voice, and if that is silent too, the person is told to check the volume.
 */
export function speak(text: string, language: WordLanguage, withVoice = !isIos()) {
  if (!speechAvailable()) return;
  try {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const voice = pickVoice(voices, language);
    // An empty list is a browser that has not loaded its voices (it speaks anyway, with the language); a list with none for
    // this language is a phone without that voice.
    if (voices.length > 0 && !voice) {
      setProblem(`Telefonen har ingen ${languageLabels[language].toLowerCase()} röst. Lägg till den i telefonens inställningar för talsyntes.`);
      return;
    }
    setProblem(null);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceTags[language];
    if (voice && withVoice) utterance.voice = voice as SpeechSynthesisVoice;
    utterance.rate = 0.9;
    clearTimeout(watchdog);
    const tapped = Date.now();
    setStatus(`Läser upp ”${text}” (${voiceTags[language]}${voice && withVoice ? `, röst ${voice.name}` : ", telefonens egen röst"}) …`);
    utterance.onstart = () => {
      clearTimeout(watchdog);
      setStatus(`Uppläsningen startade (${voiceTags[language]}${voice && withVoice ? `, röst ${voice.name}` : ", telefonens egen röst"}).`);
    };
    utterance.onend = () => {
      stopKeepAlive();
      const took = Date.now() - tapped;
      setStatus(`Uppläsningen tog ${(took / 1000).toFixed(1).replace(".", ",")} s.${isIos() ? " Hörs inget: ringsignalsknappen på sidan av telefonen får inte stå på ljudlöst (uppläsningen följer den), och volymen ska vara uppe." : " Hörs inget: kontrollera att mediavolymen är uppe."}`);
    };
    watchdog = setTimeout(() => {
      if (held !== utterance) return;
      synth.cancel();
      if (voice && withVoice) speak(text, language, false);
      else setProblem("Ingen uppläsning startade. Kontrollera att ljudet är på, att mediavolymen är uppe och att telefonen inte är på ljudlöst.");
    }, startWaitMs);
    utterance.onerror = (event) => {
      clearTimeout(watchdog);
      // Stopping one reading to start the next is no error.
      if (event.error !== "canceled" && event.error !== "interrupted") stopKeepAlive();
      if (event.error !== "canceled" && event.error !== "interrupted") setProblem("Det gick inte att läsa upp. Kontrollera ljudet och försök igen.");
    };
    held = utterance;
    if (isIos()) startKeepAlive();
    const start = () => {
      if (synth.paused) synth.resume();
      synth.speak(utterance);
    };
    clearTimeout(timer);
    if (synth.speaking || synth.pending) {
      synth.cancel();
      timer = setTimeout(start, 80);
    } else {
      start();
    }
  } catch {
    setProblem("Det gick inte att läsa upp. Kontrollera ljudet och försök igen.");
  }
}

/** True while an utterance is held on to. */
export const holding = () => held !== null;

/** For tests: forget the shared state. */
export function resetSpeech() {
  clearTimeout(timer);
  clearTimeout(watchdog);
  held = null;
  problem = null;
  status = null;
}
