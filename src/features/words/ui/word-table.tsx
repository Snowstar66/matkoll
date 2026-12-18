"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/button";
import { Chip, ChipRow } from "@/components/chip";
import { LanguageChips } from "./language-chips";
import { allRows, groupByCard, type HideMode, type WordCard, type WordRow } from "../domain/cards";
import { languageLabels, type WordLanguage } from "../domain/words";
import { HideControls, WordRows } from "./word-rows";

/**
 * Glostabellen: every word of every card in one list, in the language chosen (the cards hold them all). Group under the
 * cards' titles, hide the Swedish word or the word to practise and open them one by one, or start "Öva" on what is shown.
 */
export function WordTable({ cards, language, onLanguage, onPractice }: { cards: readonly WordCard[]; language: WordLanguage; onLanguage: (language: WordLanguage) => void; onPractice: (rows: WordRow[]) => void }) {
  const shown = useMemo(() => allRows(cards, language), [cards, language]);
  const [grouped, setGrouped] = useState(false);
  const [mode, setMode] = useState<HideMode>("none");
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());

  if (!cards.some((card) => card.words.length > 0)) {
    return (
      <p className="rounded-lg bg-surface p-4 text-body text-ink-2" data-testid="words-no-words">
        Inga ord än. Orden från dina sparade kort samlas här i en tabell.
      </p>
    );
  }

  const closed = mode === "none" ? 0 : shown.filter((row) => !opened.has(row.key)).length;
  const lineOf = (row: WordRow) => ({ key: row.key, word: row.word, swedish: row.swedish });
  const open = (key: string) => setOpened((current) => new Set([...current, key]));

  return (
    <div className="flex flex-col gap-3" data-testid="words-table">
      <LanguageChips language={language} onChange={onLanguage} />
      <ChipRow role="group" aria-label="Visa">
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
      {shown.length === 0 ? (
        <p className="rounded-lg bg-surface p-4 text-body text-ink-2" data-testid="words-none-in-language">
          Inga ord på {languageLabels[language].toLowerCase()} än. Kort som sparades innan alla språk lästes in har bara ett språk.
        </p>
      ) : grouped ? (
        groupByCard(shown).map((group) => (
          <section key={group.cardId} className="flex flex-col gap-1.5" aria-label={group.title}>
            <h2 className="px-1 text-section-label text-ink-2">{group.title}</h2>
            <WordRows lines={group.rows.map(lineOf)} mode={mode} opened={opened} onOpen={open} speakLanguage={language} testId="words-group-list" />
          </section>
        ))
      ) : (
        <WordRows lines={shown.map(lineOf)} mode={mode} opened={opened} onOpen={open} speakLanguage={language} testId="words-all" />
      )}
      <Button variant="compact-primary" fullWidth onClick={() => onPractice(shown)} data-testid="words-practice-table">
        Öva dessa ({shown.length})
      </Button>
    </div>
  );
}
