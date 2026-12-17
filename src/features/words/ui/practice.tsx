"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { StarIcon } from "@/components/icons";
import type { CardStore } from "./card-store";
import type { WordRow } from "../domain/cards";
import { exampleFor, type Phrase, textIn } from "../domain/phrases";
import { answer, currentCard, type Deck, isFinished, missedRows, progress, stars, startDeck, summaryText } from "../domain/practice";
import { languageLabels } from "../domain/words";
import { HighlightPhoto, usePhotoUrl } from "./photos";
import { SpeakButton } from "./speak-button";

/** The front of a card: the thing marked in its photo, or the Swedish word when the word has no photo to show. */
function Front({ store, row, hint }: { store: CardStore; row: WordRow; hint: boolean }) {
  const url = usePhotoUrl(store, row.cardId, row.hasPhoto && row.box !== null);
  const language = languageLabels[row.language].toLowerCase();
  const ask = row.phrase ? `Hur säger man det på ${language}?` : `Vad heter det på ${language}?`;
  return (
    <div className="flex flex-col gap-2" data-testid="words-front">
      {url && row.box ? (
        <>
          <HighlightPhoto url={url} box={row.box} />
          <p className="text-center text-body text-ink-2">Vad heter det här på {language}?</p>
          {hint ? (
            <p className="text-center text-headline text-ink" data-testid="words-hint">
              {row.swedish}
            </p>
          ) : null}
        </>
      ) : (
        <div className="flex flex-col items-center gap-1 rounded-lg bg-surface px-4 py-8 text-center">
          <p className="text-meta text-ink-2">{ask}</p>
          <p className={`${row.phrase ? "text-[1.375rem] leading-7" : "text-[1.75rem] leading-9"} font-semibold text-ink`} data-testid="words-front-swedish">
            {row.swedish}
          </p>
        </div>
      )}
    </div>
  );
}

/** One to three stars, the earned ones filled. */
function Stars({ earned, size }: { earned: number; size: number }) {
  return (
    <span className="flex items-center gap-1" role="img" aria-label={`${earned} av 3 stjärnor`} data-testid="words-stars">
      {[1, 2, 3].map((at) => (
        <StarIcon key={at} size={size} className={at <= earned ? undefined : "opacity-25 grayscale"} />
      ))}
    </span>
  );
}

/**
 * Öva: the words one at a time, built to fit a phone screen without scrolling. The card shows the thing marked in its
 * photo (or the Swedish word); "Visa svaret" turns it over. The top has the score as a game would: a star and the count
 * with a bar, and a flame for words known in a row. A word that was not known comes back a few cards later, until every
 * word has been known. The end gives one to three stars, the longest streak, and offers the hard ones again.
 */
export function Practice({ rows, store, items = [], onExit }: { rows: readonly WordRow[]; store: CardStore; /** The phrases a word can be shown in (an example under its answer). */ items?: readonly Phrase[]; onExit: () => void }) {
  const [source, setSource] = useState<readonly WordRow[]>(rows);
  const [deck, setDeck] = useState<Deck>(() => startDeck(rows));
  const [turned, setTurned] = useState(false);
  const [hint, setHint] = useState(false);
  const front = currentCard(deck);
  const example = front && turned && !front.phrase ? exampleFor(front.swedish, items, front.language) : null;

  function restart(next: readonly WordRow[]) {
    setSource(next);
    setDeck(startDeck(next));
    setTurned(false);
    setHint(false);
  }

  function respond(knew: boolean) {
    setDeck((current) => answer(current, knew));
    setTurned(false);
    setHint(false);
  }

  if (isFinished(deck)) {
    const hard = missedRows(deck, source);
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center" data-testid="words-practice-done">
        <Stars earned={stars(deck)} size={44} />
        <h2 className="text-[1.5rem] leading-8 font-semibold text-ink">{deck.total === 0 ? "Inget att öva på" : "Klart!"}</h2>
        <p className="text-body text-ink-2" data-testid="words-summary">
          {summaryText(deck)}
        </p>
        {deck.bestStreak >= 2 ? (
          <p className="rounded-pill bg-mint px-3 py-1 text-meta font-semibold text-mint-ink" data-testid="words-best-streak">
            🔥 Längsta svit: {deck.bestStreak}
          </p>
        ) : null}
        <div className="flex w-full flex-col gap-2">
          {hard.length > 0 ? (
            <Button fullWidth onClick={() => restart(hard)} data-testid="words-practice-hard">
              Öva på de svåra ({hard.length})
            </Button>
          ) : null}
          {source.length > 0 ? (
            <Button fullWidth variant={hard.length > 0 ? "secondary" : "primary"} onClick={() => restart(source)} data-testid="words-practice-again">
              Öva igen
            </Button>
          ) : null}
          <Button fullWidth variant="text" onClick={onExit} data-testid="words-practice-exit">
            Klar
          </Button>
        </div>
      </div>
    );
  }

  const { done, total } = progress(deck);
  return (
    <div className="flex flex-col gap-3" data-testid="words-practice">
      <div className="flex items-center gap-3">
        <Button variant="compact" onClick={onExit} data-testid="words-practice-exit">
          Avsluta
        </Button>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <StarIcon size={20} />
          <span className="text-meta font-semibold whitespace-nowrap text-ink tabular-nums" data-testid="words-progress">
            {done}/{total}
          </span>
          <div aria-hidden="true" className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-pill bg-fill">
            <div className="h-full rounded-pill bg-accent transition-[width]" style={{ width: `${total === 0 ? 0 : (done / total) * 100}%` }} />
          </div>
        </div>
        {deck.streak >= 2 ? (
          <span className="rounded-pill bg-mint px-2.5 py-0.5 text-meta font-semibold whitespace-nowrap text-mint-ink tabular-nums" data-testid="words-streak" role="status" aria-label={`Svit: ${deck.streak} i rad`}>
            🔥 {deck.streak}
          </span>
        ) : null}
      </div>
      {front ? <Front key={front.key} store={store} row={front} hint={hint} /> : null}
      {front && turned ? (
        <div className="flex items-center justify-center gap-1 rounded-lg bg-mint py-2 pr-1 pl-4 text-center" role="status" data-testid="words-answer">
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[1.5rem] leading-8 font-semibold text-mint-ink">{front.word}</span>
            <span className="truncate text-body text-mint-ink">{front.swedish}</span>
          </span>
          <SpeakButton word={front.word} language={front.language} className="text-mint-ink" />
        </div>
      ) : null}
      {example ? (
        <div className="flex items-center gap-1 rounded-lg bg-surface py-1.5 pr-1 pl-4" data-testid="words-example">
          <span className="flex min-w-0 flex-col">
            <span className="text-badge text-ink-3">Exempel</span>
            <span className="text-body text-ink">{textIn(example, front!.language)}</span>
            <span className="text-meta text-ink-2">{example.swedish}</span>
          </span>
          <SpeakButton word={textIn(example, front!.language) ?? ""} language={front!.language} />
        </div>
      ) : null}
      {front && !turned ? (
        <div className="flex flex-col gap-1">
          <Button fullWidth onClick={() => setTurned(true)} data-testid="words-turn">
            Visa svaret
          </Button>
          {front.hasPhoto && front.box && !hint ? (
            <Button variant="text" fullWidth onClick={() => setHint(true)} data-testid="words-show-hint">
              Visa svenskan som ledtråd
            </Button>
          ) : null}
        </div>
      ) : null}
      {front && turned ? (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => respond(false)} data-testid="words-not-yet">
            Inte än
          </Button>
          <Button onClick={() => respond(true)} data-testid="words-knew">
            Kunde den
          </Button>
        </div>
      ) : null}
    </div>
  );
}
