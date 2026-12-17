"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/button";
import { Chip, ChipRow } from "@/components/chip";
import { allRows, filterRows, groupByCard, type HideMode, languagesIn, type WordCard, type WordRow } from "../domain/cards";
import { languageLabels, type WordLanguage } from "../domain/words";
import { HideControls, WordRows } from "./word-rows";

/**
 * Glostabellen: every word of every card in one list. Filter on language, group under the cards' titles, hide the Swedish
 * word or the word to practise and open them one by one, or start "Öva" on what is shown.
 */
export function WordTable({ cards, onPractice }: { cards: readonly WordCard[]; onPractice: (rows: WordRow[]) => void }) {
  const rows = useMemo(() => allRows(cards), [cards]);
  const [language, setLanguage] = useState<WordLanguage | null>(null);
  const [grouped, setGrouped] = useState(false);
  const [mode, setMode] = useState<HideMode>("none");
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());

  if (rows.length === 0) {
    return (
      <p className="rounded-lg bg-surface p-4 text-body text-ink-2" data-testid="words-no-words">
        Inga ord än. Orden från dina sparade kort samlas här i en tabell.
      </p>
    );
  }

  const present = languagesIn(rows);
  // A language filter that no longer has a word (its card was removed) is no filter.
  const active = language !== null && present.includes(language) ? language : null;
  const shown = filterRows(rows, { language: active, cardId: null });
  const several = present.length > 1;
  const closed = mode === "none" ? 0 : shown.filter((row) => !opened.has(row.key)).length;
  const lineOf = (row: WordRow) => ({ key: row.key, word: row.word, swedish: row.swedish, language: row.language });
  const open = (key: string) => setOpened((current) => new Set([...current, key]));

  return (
    <div className="flex flex-col gap-3" data-testid="words-table">
      <ChipRow role="group" aria-label="Visa">
        {several ? (
          <>
            <Chip selected={active === null} aria-pressed={active === null} onClick={() => setLanguage(null)}>
              Alla språk
            </Chip>
            {present.map((entry) => (
              <Chip key={entry} selected={active === entry} aria-pressed={active === entry} onClick={() => setLanguage(active === entry ? null : entry)}>
                {languageLabels[entry]}
              </Chip>
            ))}
          </>
        ) : null}
        <Chip selected={grouped} aria-pressed={grouped} onClick={() => setGrouped(!grouped)} data-testid="words-group">
          Per kort
        </Chip>
      </ChipRow>
      <HideControls
        mode={mode}
        onMode={(next) => {
          setMode(next);
          setOpened(new Set());
        }}
        canRevealAll={closed > 0}
        onRevealAll={() => setOpened(new Set(shown.map((row) => row.key)))}
      />
      <p className="text-meta text-ink-2" data-testid="words-count">
        {shown.length} ord
      </p>
      {grouped ? (
        groupByCard(shown).map((group) => (
          <section key={group.cardId} className="flex flex-col gap-1.5" aria-label={group.title}>
            <h2 className="px-1 text-section-label text-ink-2">{group.title}</h2>
            <WordRows lines={group.rows.map(lineOf)} mode={mode} opened={opened} onOpen={open} testId="words-group-list" />
          </section>
        ))
      ) : (
        <WordRows lines={shown.map(lineOf)} mode={mode} opened={opened} onOpen={open} showLanguage={several && active === null} testId="words-all" />
      )}
      <Button fullWidth onClick={() => onPractice(shown)} data-testid="words-practice-table">
        Öva dessa ({shown.length})
      </Button>
    </div>
  );
}
