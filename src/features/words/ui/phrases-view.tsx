"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/button";
import { Chip, ChipRow } from "@/components/chip";
import { Notice } from "@/components/notice";
import { postAi } from "@/lib/ai-client";
import type { HideMode, WordRow } from "../domain/cards";
import {
  categoriesIn,
  categoryLabel,
  extraFrom,
  filterItems,
  knownTexts,
  maxExtras,
  type Phrase,
  type PhraseCategory,
  type PhraseKind,
  phraseCategories,
  phraseRows,
  textIn,
  textKey,
} from "../domain/phrases";
import { languageLabels, type WordLanguage } from "../domain/words";
import { LanguageChips } from "./language-chips";
import { HideControls, WordRows } from "./word-rows";

type FetchedItem = { swedish: string; words: Record<WordLanguage, string> };

const kindLabels: Record<PhraseKind, string> = { phrase: "Fraser", word: "Glosor" };

/**
 * Fraser och glosor: everyday phrases and common words for a tourist, in the language shown, sorted into categories.
 * They come with the app and have no photo behind them. Hide the Swedish or the phrase to practise, hear one read aloud,
 * start "Öva" on what is shown, or fetch new ones with the AI: the ones already had (the app's, the ones fetched, the
 * words of the cards) are sent along, so only new ones come back, and they are kept on this phone.
 */
export function PhrasesView({
  items,
  extras,
  onExtras,
  cardWords,
  language,
  onLanguage,
  onPractice,
}: {
  items: readonly Phrase[];
  extras: readonly Phrase[];
  onExtras: (next: Phrase[]) => void;
  /** The Swedish words of every card, so none of them is fetched again. */
  cardWords: readonly string[];
  language: WordLanguage;
  onLanguage: (language: WordLanguage) => void;
  onPractice: (rows: WordRow[]) => void;
}) {
  const [kind, setKind] = useState<PhraseKind>("phrase");
  const [category, setCategory] = useState<PhraseCategory | null>(null);
  const [mode, setMode] = useState<HideMode>("none");
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; alert: boolean } | null>(null);
  const request = useRef<AbortController | null>(null);

  const ofKind = filterItems(items, { kind, category: null });
  const present = categoriesIn(ofKind);
  // A category that has nothing of this kind is no filter.
  const active = category !== null && present.includes(category) ? category : null;
  const shown = filterItems(items, { kind, category: active }).filter((item) => textIn(item, language) !== null);
  const lines = shown.map((item) => ({ key: item.id, word: textIn(item, language) ?? "–", swedish: item.swedish }));
  const closed = mode === "none" ? 0 : lines.filter((line) => !opened.has(line.key)).length;

  /** Where fetched ones go: the chosen category, else the one with the fewest of this kind. */
  const target: PhraseCategory =
    active ??
    phraseCategories.map((entry) => entry.id).reduce((least, id) => (ofKind.filter((item) => item.category === id).length < ofKind.filter((item) => item.category === least).length ? id : least));

  async function fetchMore() {
    if (busy) return;
    if (extras.length >= maxExtras) return setMessage({ text: `Du har hämtat ${maxExtras} stycken. Det räcker så länge.`, alert: false });
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setMessage(null);
    try {
      const answer = await postAi<{ items: FetchedItem[] }>(
        "/api/words/more",
        { kind: kind === "word" ? "words" : "phrases", topic: categoryLabel(target), known: knownTexts(items, cardWords) },
        controller.signal,
      );
      if (request.current !== controller) return;
      // Stopped: nothing to say.
      if (!answer.ok && answer.error === undefined) return;
      if (!answer.ok) return setMessage({ text: answer.error.message, alert: true });
      const have = new Set(items.map((item) => textKey(item.swedish)));
      const fresh = answer.data.items.filter((item) => !have.has(textKey(item.swedish))).map((item) => extraFrom(kind, target, item));
      if (fresh.length === 0) return setMessage({ text: "Inget nytt just nu. Prova ett annat tema.", alert: false });
      onExtras([...fresh, ...extras].slice(0, maxExtras));
      setMessage({ text: `${fresh.length} nya ${kind === "word" ? "glosor" : "fraser"} i ${categoryLabel(target).toLowerCase()}.`, alert: false });
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <div className="flex flex-col gap-3" data-testid="words-phrases">
      <LanguageChips language={language} onChange={onLanguage} />
      <ChipRow role="radiogroup" aria-label="Typ" data-testid="phrases-kind">
        {(Object.keys(kindLabels) as PhraseKind[]).map((entry) => (
          <Chip
            key={entry}
            role="radio"
            aria-checked={kind === entry}
            selected={kind === entry}
            count={filterItems(items, { kind: entry, category: null }).length}
            onClick={() => {
              setKind(entry);
              setOpened(new Set());
            }}
          >
            {kindLabels[entry]}
          </Chip>
        ))}
      </ChipRow>
      <ChipRow role="radiogroup" aria-label="Tema" data-testid="phrases-category">
        <Chip role="radio" aria-checked={active === null} selected={active === null} onClick={() => setCategory(null)}>
          Alla
        </Chip>
        {present.map((id) => (
          <Chip key={id} role="radio" aria-checked={active === id} selected={active === id} onClick={() => setCategory(id)}>
            {categoryLabel(id)}
          </Chip>
        ))}
      </ChipRow>
      <HideControls
        mode={mode}
        onMode={(next) => {
          setMode(next);
          setOpened(new Set());
        }}
        canRevealAll={closed > 0}
        onRevealAll={() => setOpened(new Set(lines.map((line) => line.key)))}
      />
      <p className="text-meta text-ink-2" data-testid="phrases-count">
        {lines.length} {kind === "word" ? "glosor" : "fraser"} på {languageLabels[language].toLowerCase()}
      </p>
      <WordRows lines={lines} mode={mode} opened={opened} onOpen={(key) => setOpened((current) => new Set([...current, key]))} speakLanguage={language} wrap testId="phrases-list" />
      <Button fullWidth disabled={shown.length === 0} onClick={() => onPractice(phraseRows(shown, language))} data-testid="phrases-practice">
        Öva dessa ({shown.length})
      </Button>
      <div className="flex flex-col gap-1 rounded-lg bg-surface p-3">
        <p className="text-meta text-ink-2">
          Fler {kind === "word" ? "glosor" : "fraser"} för {categoryLabel(target).toLowerCase()}, sådana du inte redan har. Varje hämtning kostar ett AI-anrop.
        </p>
        <Button variant="secondary" fullWidth disabled={busy} onClick={() => void fetchMore()} data-testid="phrases-fetch">
          {busy ? "Hämtar …" : `Hämta nya ${kind === "word" ? "glosor" : "fraser"}`}
        </Button>
        {message ? (
          <div data-testid="phrases-message">
            <Notice role={message.alert ? "alert" : "status"}>{message.text}</Notice>
          </div>
        ) : null}
      </div>
    </div>
  );
}
