"use client";

import { useEffect, useState } from "react";
import type { CardStore } from "./card-store";
import { type CardWord } from "../domain/cards";
import { inPhotoOrder, labelSpot, type WordBox, type WordLanguage, wordIn } from "../domain/words";

/** The object URL of a card's photo, read from the store; `null` while it is read or when the card has none. */
export function usePhotoUrl(store: CardStore | null, id: string | null, hasPhoto: boolean): string | null {
  const [state, setState] = useState<{ id: string; url: string } | null>(null);
  useEffect(() => {
    if (!store || !id || !hasPhoto) return;
    let url: string | null = null;
    let cancelled = false;
    void store.photo(id).then((blob) => {
      if (cancelled || !blob) return;
      url = URL.createObjectURL(blob);
      setState({ id, url });
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [store, id, hasPhoto]);
  return state && state.id === id && hasPhoto ? state.url : null;
}

/**
 * The photo with each word, in `language`, as a label on its thing (the Swedish word where it has no name in that language). The labels are see-through (and blur what is behind them a little),
 * so the thing under a label can still be seen; a tap on a label shows the Swedish word under it, and that label is
 * firmer so it can be read.
 */
export function LabelledPhoto({ url, words, language, label = "Ditt foto, med sakerna namngivna" }: { url: string; words: readonly CardWord[]; language: WordLanguage; label?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="relative overflow-hidden rounded-lg bg-surface" data-testid="words-photo">
      {/* A photo the person took, held in memory: no next/image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={label} className="block w-full" />
      {inPhotoOrder(words).map((entry) => {
        if (!entry.box) return null;
        const spot = labelSpot(entry.box);
        const shown = open === entry.swedish;
        const word = wordIn(entry, language) ?? entry.swedish;
        return (
          <button
            key={entry.swedish}
            type="button"
            data-testid="words-label"
            aria-pressed={shown}
            aria-label={`${word}, ${entry.swedish}`}
            onClick={() => setOpen(shown ? null : entry.swedish)}
            style={{ left: `${spot.left}%`, top: `${spot.top}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-md px-1.5 py-px text-center text-meta leading-5 font-semibold whitespace-nowrap text-ink backdrop-blur-sm outline-1 outline-border/60 focus-visible:outline-2 focus-visible:outline-accent ${shown ? "bg-surface/85" : "bg-surface/55"}`}
          >
            {word}
            {shown && word !== entry.swedish ? <span className="block text-[0.75rem] leading-4 font-normal text-ink-2">{entry.swedish}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/**
 * The photo with everything but one thing dimmed and a ring round it: "what is this called?". The photo is kept to a
 * third of the screen's height (the box is drawn over a wrapper as big as the picture itself, so the ring stays on the
 * thing), so the card, the answer and the buttons fit without scrolling.
 */
export function HighlightPhoto({ url, box }: { url: string; box: WordBox }) {
  return (
    <div className="flex justify-center" data-testid="words-highlight">
      <div className="relative inline-block max-w-full overflow-hidden rounded-lg bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="Sak i fotot som du ska namnge" className="block max-h-[32dvh] w-auto max-w-full" />
        <div
          aria-hidden="true"
          className="absolute rounded-md outline-[3px] outline-accent shadow-[0_0_0_9999px_var(--photo-shade)]"
          style={{ left: `${box.left * 100}%`, top: `${box.top * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` }}
        />
      </div>
    </div>
  );
}
