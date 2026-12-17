"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { Chip } from "@/components/chip";
import type { CardStore } from "./card-store";
import type { WordRow } from "../domain/cards";
import { answer, currentCard, type Deck, isFinished, missedRows, progress, startDeck, summaryText } from "../domain/practice";
import { languageLabels } from "../domain/words";
import { HighlightPhoto, usePhotoUrl } from "./photos";

/** The front of a card: the thing marked in its photo, or the Swedish word when the word has no photo to show. */
function Front({ store, row, hint }: { store: CardStore; row: WordRow; hint: boolean }) {
  const url = usePhotoUrl(store, row.cardId, row.hasPhoto && row.box !== null);
  return (
    <div className="flex flex-col gap-3" data-testid="words-front">
      {url && row.box ? (
        <>
          <HighlightPhoto url={url} box={row.box} />
          <p className="text-center text-body text-ink-2">Vad heter det här på {languageLabels[row.language].toLowerCase()}?</p>
          {hint ? (
            <p className="text-center text-headline text-ink" data-testid="words-hint">
              {row.swedish}
            </p>
          ) : null}
        </>
      ) : (
        <div className="flex flex-col items-center gap-1 rounded-lg bg-surface px-4 py-10 text-center">
          <p className="text-meta text-ink-2">Vad heter det på {languageLabels[row.language].toLowerCase()}?</p>
          <p className="text-[1.75rem] leading-9 font-semibold text-ink" data-testid="words-front-swedish">
            {row.swedish}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Öva: the words one at a time. The card shows the thing marked in its photo (or the Swedish word); "Visa svaret" turns
 * it over. A word that was not known comes back a few cards later, until every word has been known. The end says how many
 * were known at the first try, and offers to go through the hard ones again.
 */
export function Practice({ rows, store, onExit }: { rows: readonly WordRow[]; store: CardStore; onExit: () => void }) {
  const [source, setSource] = useState<readonly WordRow[]>(rows);
  const [deck, setDeck] = useState<Deck>(() => startDeck(rows));
  const [turned, setTurned] = useState(false);
  const [hint, setHint] = useState(false);
  const front = currentCard(deck);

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
      <div className="flex flex-col items-center gap-4 py-8 text-center" data-testid="words-practice-done">
        <h2 className="text-[1.5rem] leading-8 font-semibold text-ink">{deck.total === 0 ? "Inget att öva på" : "Klart!"}</h2>
        <p className="text-body text-ink-2" data-testid="words-summary">
          {summaryText(deck)}
        </p>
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
    <div className="flex flex-col gap-4" data-testid="words-practice">
      <div className="flex items-center justify-between gap-3">
        <Button variant="compact" onClick={onExit} data-testid="words-practice-exit">
          Avsluta
        </Button>
        <span className="text-meta text-ink-2" data-testid="words-progress">
          {done} av {total} klara
        </span>
      </div>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-pill bg-fill">
        <div className="h-full rounded-pill bg-accent transition-[width]" style={{ width: `${total === 0 ? 0 : (done / total) * 100}%` }} />
      </div>
      {front ? <Front key={front.key} store={store} row={front} hint={hint} /> : null}
      {front && turned ? (
        <div className="flex flex-col items-center gap-0.5 rounded-lg bg-mint px-4 py-4 text-center" role="status" data-testid="words-answer">
          <span className="text-[1.5rem] leading-8 font-semibold text-mint-ink">{front.word}</span>
          <span className="text-body text-mint-ink">{front.swedish}</span>
        </div>
      ) : null}
      {front && !turned ? (
        <>
          <Button fullWidth onClick={() => setTurned(true)} data-testid="words-turn">
            Visa svaret
          </Button>
          {front.hasPhoto && front.box && !hint ? (
            <Chip selected={false} action className="self-center" onClick={() => setHint(true)} data-testid="words-show-hint">
              Visa svenskan som ledtråd
            </Chip>
          ) : null}
        </>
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
