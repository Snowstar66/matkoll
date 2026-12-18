// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pickVoice, resetSpeech, speak, speechProblem, speechStatus, startWaitMs } from "./speech";

const voice = (lang: string, name = lang) => ({ lang, name });

describe("pickVoice", () => {
  it("takes the voice of the exact region, else any of the language, else none", () => {
    const voices = [voice("en-US"), voice("es_MX"), voice("es-ES"), voice("fr-CA")];
    expect(pickVoice(voices, "es")).toBe(voices[2]);
    expect(pickVoice(voices, "fr")).toBe(voices[3]);
    expect(pickVoice(voices, "en")).toBe(voices[0]);
    expect(pickVoice(voices, "de")).toBeNull();
    expect(pickVoice([voice("es_MX")], "es")).toEqual(voice("es_MX"));
  });
});

describe("speak", () => {
  const spoken: SpeechSynthesisUtterance[] = [];
  let voices: ReturnType<typeof voice>[] = [];
  const synth = { speaking: false, pending: false, paused: false, getVoices: () => voices, speak: (u: SpeechSynthesisUtterance) => void spoken.push(u), cancel: vi.fn(), resume: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() };

  beforeEach(() => {
    spoken.length = 0;
    voices = [voice("es-ES"), voice("de-DE")];
    synth.speaking = false;
    synth.paused = false;
    synth.cancel.mockClear();
    synth.resume.mockClear();
    vi.stubGlobal("speechSynthesis", synth);
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        lang = "";
        voice: unknown = null;
        rate = 1;
        onerror: ((event: { error: string }) => void) | null = null;
        constructor(public text: string) {}
      },
    );
    Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
    resetSpeech();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("reads the text with the voice of the language, resuming a speech left paused", () => {
    synth.paused = true;
    speak("el agua", "es");
    expect(spoken).toHaveLength(1);
    expect(spoken[0]).toMatchObject({ text: "el agua", lang: "es-ES", voice: voices[0] });
    expect(synth.resume).toHaveBeenCalled();
    expect(speechProblem()).toBeNull();
  });

  it("says so, and is silent, when the phone has no voice for the language", () => {
    speak("the water", "en");
    expect(spoken).toHaveLength(0);
    expect(speechProblem()).toMatch(/ingen engelska röst/);
    speak("el agua", "es");
    expect(speechProblem()).toBeNull();
  });

  it("speaks anyway while the browser has not loaded its voices", () => {
    voices = [];
    speak("l'eau", "fr");
    expect(spoken).toHaveLength(1);
    expect(speechProblem()).toBeNull();
  });

  it("waits a moment after stopping what was being read, so the browser does not swallow the next one", () => {
    vi.useFakeTimers();
    synth.speaking = true;
    speak("uno", "es");
    expect(synth.cancel).toHaveBeenCalled();
    expect(spoken).toHaveLength(0);
    vi.advanceTimersByTime(100);
    expect(spoken).toHaveLength(1);
  });

  it("reports an error of the voice, but not the stop of one reading for the next", () => {
    speak("uno", "es");
    spoken[0]!.onerror?.({ error: "interrupted" } as SpeechSynthesisErrorEvent);
    expect(speechProblem()).toBeNull();
    spoken[0]!.onerror?.({ error: "audio-busy" } as SpeechSynthesisErrorEvent);
    expect(speechProblem()).toMatch(/Det gick inte att läsa upp/);
  });

  it("tries once more without a chosen voice when nothing starts, and then says to check the volume", () => {
    vi.useFakeTimers();
    speak("el agua", "es");
    expect(spoken).toHaveLength(1);
    expect(spoken[0]!.voice).toBe(voices[0]);
    vi.advanceTimersByTime(startWaitMs + 10);
    expect(spoken).toHaveLength(2);
    expect(spoken[1]!.voice).toBeNull();
    expect(speechProblem()).toBeNull();
    vi.advanceTimersByTime(startWaitMs + 10);
    expect(spoken).toHaveLength(2);
    expect(speechProblem()).toMatch(/Kontrollera att ljudet är på/);
  });

  it("is content when the reading starts", () => {
    vi.useFakeTimers();
    speak("el agua", "es");
    (spoken[0] as unknown as { onstart: () => void }).onstart();
    vi.advanceTimersByTime(startWaitMs * 2);
    expect(spoken).toHaveLength(1);
    expect(speechProblem()).toBeNull();
  });

  it("says in words what happened: that it started and how long it took, with a hint about the sound", () => {
    speak("el agua", "es");
    expect(speechStatus()).toMatch(/Läser upp/);
    (spoken[0] as unknown as { onstart: () => void }).onstart();
    expect(speechStatus()).toMatch(/startade/);
    (spoken[0] as unknown as { onend: () => void }).onend();
    expect(speechStatus()).toMatch(/tog .* s\..*mediavolymen/);
  });
});
