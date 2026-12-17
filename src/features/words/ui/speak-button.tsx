"use client";

import { SpeakerIcon } from "@/components/icons";
import type { WordLanguage } from "../domain/words";
import { speak, speechAvailable } from "./speech";

/** "Lyssna": reads the word aloud. Not drawn where the browser has no speech. */
export function SpeakButton({ word, language, className = "" }: { word: string; language: WordLanguage; className?: string }) {
  if (!speechAvailable()) return null;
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
