"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { Chip, ChipRow } from "@/components/chip";
import { CheckIcon } from "@/components/icons";
import type { CardStore } from "./card-store";
import { allRows, dayLabel, type WordCard, type WordRow } from "../domain/cards";
import type { WordLanguage } from "../domain/words";
import { usePhotoUrl } from "./photos";

function Thumb({ store, card }: { store: CardStore; card: WordCard }) {
  const url = usePhotoUrl(store, card.id, card.hasPhoto);
  return (
    <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-fill text-ink-3">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        "Aa"
      )}
    </span>
  );
}

/** The round tick of a card in "Välj kort". */
function Tick({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${on ? "border-accent bg-accent text-on-accent" : "border-border bg-surface text-transparent"}`}>
      <CheckIcon size={16} />
    </span>
  );
}

/**
 * The saved cards, newest first, each with its photo as a small picture, its title and number of words. "Välj kort"
 * turns the list into a choice of several cards (a tap on a row ticks it) and "Öva valda" practises the words of all
 * of them together, in the language shown.
 */
export function CardsList({
  cards,
  store,
  language,
  onOpen,
  onPractice,
}: {
  cards: readonly WordCard[];
  store: CardStore;
  language: WordLanguage;
  onOpen: (id: string) => void;
  onPractice: (rows: WordRow[]) => void;
}) {
  const [choosing, setChoosing] = useState(false);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());

  if (cards.length === 0) {
    return (
      <p className="rounded-lg bg-surface p-4 text-body text-ink-2" data-testid="words-no-cards">
        Inga kort än. Fota något och tryck Spara kort, så hamnar det här, med bilden och orden, och du kan öva på det senare.
      </p>
    );
  }

  // A card that was removed while it was ticked is no longer chosen.
  const picked = cards.filter((card) => chosen.has(card.id));
  const rows = allRows(picked, language);
  const toggle = (id: string) =>
    setChosen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const stop = () => {
    setChoosing(false);
    setChosen(new Set());
  };

  return (
    <div className="flex flex-col gap-3">
      <ChipRow role="group" aria-label="Välj">
        <Chip selected={choosing} aria-pressed={choosing} onClick={() => (choosing ? stop() : setChoosing(true))} data-testid="words-choose">
          Välj kort
        </Chip>
        {choosing ? (
          <Chip selected={false} action onClick={() => setChosen(picked.length === cards.length ? new Set() : new Set(cards.map((card) => card.id)))} data-testid="words-choose-all">
            {picked.length === cards.length ? "Välj inga" : "Välj alla"}
          </Chip>
        ) : null}
      </ChipRow>
      <ul className="flex flex-col rounded-lg bg-surface" data-testid="words-cards">
        {cards.map((card) => {
          const on = chosen.has(card.id);
          return (
            <li key={card.id} className="border-t border-hairline first:border-t-0">
              <button
                type="button"
                onClick={() => (choosing ? toggle(card.id) : onOpen(card.id))}
                role={choosing ? "checkbox" : undefined}
                aria-checked={choosing ? on : undefined}
                className="flex min-h-[4.5rem] w-full items-center gap-3 px-4 py-2 text-left"
                data-testid="words-card-row"
              >
                {choosing ? <Tick on={on} /> : null}
                <Thumb store={store} card={card} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-row-title text-ink">{card.title}</span>
                  <span className="block truncate text-meta text-ink-2">
                    {card.words.length} ord · {dayLabel(card.createdAt)}
                  </span>
                </span>
                {choosing ? null : (
                  <span aria-hidden="true" className="text-ink-3">
                    ›
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {choosing ? (
        <div className="flex flex-col gap-1">
          <Button variant="compact-primary" fullWidth disabled={rows.length === 0} onClick={() => onPractice(rows)} data-testid="words-practice-chosen">
            {picked.length === 0 ? "Välj kort att öva på" : `Öva valda (${picked.length} kort, ${rows.length} ord)`}
          </Button>
          <Button variant="compact" fullWidth onClick={stop} data-testid="words-choose-done">
            Klar med att välja
          </Button>
        </div>
      ) : null}
    </div>
  );
}
