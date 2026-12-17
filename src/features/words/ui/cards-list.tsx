"use client";

import type { CardStore } from "./card-store";
import { dayLabel, type WordCard } from "../domain/cards";
import { languageLabels } from "../domain/words";
import { usePhotoUrl } from "./photos";

function Thumb({ store, card }: { store: CardStore; card: WordCard }) {
  const url = usePhotoUrl(store, card.id, card.hasPhoto);
  return (
    <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-fill text-ink-3">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        "Aa"
      )}
    </span>
  );
}

/** The saved cards, newest first, each with its photo as a small picture, its title, language and number of words. */
export function CardsList({ cards, store, onOpen }: { cards: readonly WordCard[]; store: CardStore; onOpen: (id: string) => void }) {
  if (cards.length === 0) {
    return (
      <p className="rounded-lg bg-surface p-4 text-body text-ink-2" data-testid="words-no-cards">
        Inga kort än. Fota något och tryck Spara kort, så hamnar det här, med bilden och orden, och du kan öva på det senare.
      </p>
    );
  }
  return (
    <ul className="flex flex-col rounded-lg bg-surface" data-testid="words-cards">
      {cards.map((card) => (
        <li key={card.id} className="border-t border-hairline first:border-t-0">
          <button type="button" onClick={() => onOpen(card.id)} className="flex min-h-[4.5rem] w-full items-center gap-3 px-4 py-2 text-left" data-testid="words-card-row">
            <Thumb store={store} card={card} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-row-title text-ink">{card.title}</span>
              <span className="block truncate text-meta text-ink-2">
                {languageLabels[card.language]} · {card.words.length} ord · {dayLabel(card.createdAt)}
              </span>
            </span>
            <span aria-hidden="true" className="text-ink-3">
              ›
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
