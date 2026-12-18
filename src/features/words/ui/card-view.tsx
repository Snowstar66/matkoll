"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { Chip } from "@/components/chip";
import { useConfirmDelete } from "@/components/confirm-delete";
import { FieldLabel, Input } from "@/components/field";
import { Notice } from "@/components/notice";
import type { CardStore } from "./card-store";
import { allRows, cleanTitle, dayLabel, type HideMode, maxTitleChars, type WordCard, type WordRow, withoutWord } from "../domain/cards";
import { type WordLanguage, wordIn } from "../domain/words";
import { LanguageChips } from "./language-chips";
import { LabelledPhoto, usePhotoUrl } from "./photos";
import { HideControls, WordRows } from "./word-rows";

/**
 * One card: its photo with the words on it, its title (changed in place), its words (each can go) and "Öva". The words
 * are shown in the chosen language, which can be changed here without reading the photo again; "Föregående" and "Nästa"
 * go to the card before and after it in the list (`null` for a button that has nowhere to go).
 */
export function CardView({
  card,
  store,
  language,
  onLanguage,
  position,
  onPrev,
  onNext,
  onBack,
  onChanged,
  onDeleted,
  onPractice,
}: {
  card: WordCard;
  store: CardStore;
  language: WordLanguage;
  onLanguage: (language: WordLanguage) => void;
  position: { index: number; total: number };
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
  onBack: () => void;
  onChanged: (card: WordCard) => void;
  onDeleted: (id: string) => void;
  onPractice: (rows: WordRow[]) => void;
}) {
  const url = usePhotoUrl(store, card.id, card.hasPhoto);
  const [title, setTitle] = useState(card.title);
  const [mode, setMode] = useState<HideMode>("none");
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const { requestDelete, dialog } = useConfirmDelete();

  async function change(next: WordCard) {
    try {
      await store.update(next);
      onChanged(next);
      setError(null);
    } catch {
      setError("Det gick inte att spara ändringen. Försök igen.");
    }
  }

  function saveTitle() {
    const cleaned = cleanTitle(title, card.title);
    setTitle(cleaned);
    if (cleaned !== card.title) void change({ ...card, title: cleaned });
  }

  const lines = card.words.map((entry) => ({ key: entry.swedish, word: wordIn(entry, language) ?? "–", swedish: entry.swedish }));
  const closed = mode === "none" ? 0 : lines.filter((line) => !opened.has(line.key)).length;

  return (
    <div className="flex flex-col gap-4" data-testid="words-card">
      <div className="flex items-center justify-between gap-3">
        <Button variant="compact" onClick={onBack} data-testid="words-card-back">
          ‹ Kort
        </Button>
        <span className="text-meta text-ink-2">{dayLabel(card.createdAt)}</span>
      </div>
      <div className="flex items-center justify-between gap-3" data-testid="words-card-nav">
        <Button variant="compact" onClick={onPrev ?? undefined} disabled={onPrev === null} aria-label="Föregående kort" data-testid="words-card-prev">
          ‹ Föregående
        </Button>
        <span className="text-meta text-ink-2" data-testid="words-card-position">
          {position.index + 1} av {position.total}
        </span>
        <Button variant="compact" onClick={onNext ?? undefined} disabled={onNext === null} aria-label="Nästa kort" data-testid="words-card-next">
          Nästa ›
        </Button>
      </div>
      <LanguageChips language={language} onChange={onLanguage} />
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor="words-card-title">Rubrik</FieldLabel>
        <Input
          id="words-card-title"
          value={title}
          maxLength={maxTitleChars}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={saveTitle}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      </div>
      {url ? <LabelledPhoto url={url} words={card.words} language={language} /> : null}
      {error ? <Notice role="alert">{error}</Notice> : null}
      {lines.length > 0 ? (
        <>
          <HideControls
            mode={mode}
            onMode={(next) => {
              setMode(next);
              setOpened(new Set());
            }}
            canRevealAll={closed > 0}
            onRevealAll={() => setOpened(new Set(lines.map((line) => line.key)))}
          />
          <WordRows
            lines={lines}
            mode={mode}
            opened={opened}
            speakLanguage={language}
            onOpen={(key) => setOpened((current) => new Set([...current, key]))}
            onRemove={(key) => void change(withoutWord(card, key))}
          />
          <Button variant="compact-primary" fullWidth onClick={() => onPractice(allRows([card], language))} data-testid="words-practice-card">
            Öva det här kortet
          </Button>
        </>
      ) : (
        <p className="text-body text-ink-2">Inga ord kvar på kortet.</p>
      )}
      <Chip
        selected={false}
        action
        className="self-start text-danger"
        onClick={() =>
          requestDelete({
            question: `Ta bort kortet ${card.title}?`,
            detail: "Kortet och bilden finns bara på den här telefonen.",
            onConfirm: async () => {
              try {
                await store.remove(card.id);
                onDeleted(card.id);
              } catch {
                setError("Det gick inte att ta bort kortet. Försök igen.");
              }
            },
          })
        }
        data-testid="words-card-delete"
      >
        Ta bort kortet
      </Chip>
      {dialog}
    </div>
  );
}
