"use client";

import { useEffect, useSyncExternalStore } from "react";
import { SpeakerIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import type { WordLanguage } from "../domain/words";
import { speak, speechAvailable, speechProblem, speechStatus, subscribeSpeechProblem, warmVoices } from "./speech";

const noopSubscribe = () => () => {};

/** "Lyssna": reads the word aloud. Not drawn where the browser has no speech. */
export function SpeakButton({ word, language, className = "" }: { word: string; language: WordLanguage; className?: string }) {
  // The browser's voices load in the background: ask for them early.
  useEffect(() => warmVoices(), []);
  // Off on the server and while hydrating, so the two agree.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!mounted || !speechAvailable()) return null;
  return (
    <button
      type="button"
      onClick={() => speak(word, language)}
      aria-label={`Lyssna på ${word}`}
      data-testid="words-speak"
      className={`flex size-tap shrink-0 items-center justify-center rounded-md text-ink-2 focus-visible:-outline-offset-2 hover:bg-hairline active:bg-hairline ${className}`}
    >
      <SpeakerIcon size={22} />
    </button>
  );
}

/** What went wrong with the last reading (no voice for the language, no sound): one note for all the buttons of the screen. */
export function SpeechNote() {
  const problem = useSyncExternalStore(subscribeSpeechProblem, speechProblem, () => null);
  const status = useSyncExternalStore(subscribeSpeechProblem, speechStatus, () => null);
  if (!problem && !status) return null;
  return (
    <div data-testid="words-speech-note" className="flex flex-col gap-1">
      {problem ? <Notice role="status">{problem}</Notice> : null}
      {status ? (
        <p className="text-meta text-ink-2" data-testid="words-speech-status">
          {status}
        </p>
      ) : null}
    </div>
  );
}
