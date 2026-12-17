"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AiWorking } from "@/components/ai-working";
import { Button } from "@/components/button";
import { Chip, ChipRow } from "@/components/chip";
import { useConfirmDelete } from "@/components/confirm-delete";
import { CameraIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { TrashButton } from "@/components/trash-button";
import { useCoarsePointer } from "@/components/use-coarse-pointer";
import { postAiForm } from "@/lib/ai-client";
import { downscaleImage } from "@/lib/downscale-image";
import { errorMessages } from "@/lib/errors";
import { maxPlacePhotoSide } from "@/lib/images";
import { useOption } from "@/lib/use-option";
import {
  inPhotoOrder,
  isWordLanguage,
  labelSpot,
  languageLabels,
  readLanguage,
  readSavedWords,
  savedWordKey,
  type SavedWord,
  type ShownWord,
  withoutSaved,
  withSaved,
  type WordLanguage,
  wordLanguages,
  writeLanguage,
  writeSavedWords,
} from "../domain/words";

// Glosor (Tillval, off by default): take a photo of a room or anything else, pick one of four languages, and the
// things in it are named right in the photo, once per kind. A tap on a label also shows the Swedish word. The words
// can be saved to a list on this phone. The reading is POST /api/words/read; the photo is only held in this tab's
// memory and never stored.

const noopSubscribe = () => () => {};

type Reading = { url: string; language: WordLanguage; words: ShownWord[] };

/**
 * The photo with each word as a label on its thing; a tap on a label shows the Swedish word under it. The labels are
 * see-through (and blur what is behind them a little), so the thing under a label can still be seen; an opened label,
 * with the Swedish word, is firmer so it can be read.
 */
function LabelledPhoto({ reading, savedKeys }: { reading: Reading; savedKeys: ReadonlySet<string> }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="relative overflow-hidden rounded-lg bg-surface" data-testid="words-photo">
      {/* A photo the person just took, held in memory: no next/image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={reading.url} alt="Ditt foto, med sakerna namngivna" className="block w-full" />
      {inPhotoOrder(reading.words).map((entry) => {
        if (!entry.box) return null;
        const spot = labelSpot(entry.box);
        const shown = open === entry.word;
        const saved = savedKeys.has(savedWordKey({ word: entry.word, language: reading.language }));
        return (
          <button
            key={entry.word}
            type="button"
            data-testid="words-label"
            aria-pressed={shown}
            aria-label={`${entry.word}, ${entry.swedish}`}
            onClick={() => setOpen(shown ? null : entry.word)}
            style={{ left: `${spot.left}%`, top: `${spot.top}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-md px-1.5 py-px text-center text-meta leading-5 font-semibold whitespace-nowrap text-ink backdrop-blur-sm outline-1 outline-border/60 focus-visible:outline-2 focus-visible:outline-accent ${shown ? "bg-surface/85" : "bg-surface/55"}`}
          >
            {entry.word}
            {saved ? <span aria-hidden="true"> ★</span> : null}
            {shown ? <span className="block text-[0.75rem] leading-4 font-normal text-ink-2">{entry.swedish}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export function WordsScreen() {
  const enabled = useOption("wordLearning");
  // Off on the server and during hydration: nothing flashes for people who have it on.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const touch = useCoarsePointer();
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const [language, setLanguage] = useState<WordLanguage>("es");
  const [saved, setSaved] = useState<SavedWord[]>([]);
  const [reading, setReading] = useState<Reading | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { requestDelete, dialog } = useConfirmDelete();
  const urlRef = useRef<string | null>(null);

  // What was chosen and saved last time, read after hydration only.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setLanguage(readLanguage());
    setSaved(readSavedWords());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  useEffect(
    () => () => {
      request.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  if (!mounted) return null;
  if (!enabled) {
    return (
      <Notice
        action={
          <Link href="/installningar/tillval" className="inline-flex min-h-tap items-center pl-3 font-semibold underline">
            Öppna Tillval
          </Link>
        }
      >
        Glosor är avstängt. Slå på det under Inställningar, Tillval.
      </Notice>
    );
  }

  const savedKeys = new Set(saved.map(savedWordKey));

  function chooseLanguage(next: WordLanguage) {
    setLanguage(next);
    writeLanguage(next);
  }

  function update(next: SavedWord[]) {
    setSaved(next);
    writeSavedWords(next);
  }

  function entryOf(word: ShownWord, wordLanguage: WordLanguage): SavedWord {
    return { word: word.word, swedish: word.swedish, language: wordLanguage, savedAt: new Date().toISOString() };
  }

  function toggleSaved(word: ShownWord, wordLanguage: WordLanguage) {
    const entry = entryOf(word, wordLanguage);
    update(savedKeys.has(savedWordKey(entry)) ? withoutSaved(saved, entry) : withSaved(saved, [entry]));
  }

  async function read(file: File) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const chosen = language;
    setError(null);
    setBusy(true);
    try {
      const small = await downscaleImage(file, { maxSide: maxPlacePhotoSide });
      if (controller.signal.aborted) return;
      if (!small.ok) return setError(small.error.message);
      const form = new FormData();
      form.set("image", small.data, "foto.jpg");
      form.set("language", chosen);
      const answer = await postAiForm<{ words: ShownWord[] }>("/api/words/read", form, controller.signal);
      if (request.current !== controller) return;
      // Stopped by "Avbryt": nothing to say.
      if (!answer.ok && answer.error === undefined) return;
      if (!answer.ok) return setError(answer.error.message);
      if (answer.data.words.length === 0) return setError("Jag hittade inget tydligt att namnge. Prova en annan bild eller kom närmare.");
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = URL.createObjectURL(small.data);
      setReading({ url: urlRef.current, language: chosen, words: answer.data.words });
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  function cancel() {
    request.current?.abort();
    request.current = null;
    setBusy(false);
  }

  function onChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void read(file);
  }

  const openCamera = () => (touch && camera.current ? camera : picker).current?.click();
  const unsaved = reading ? reading.words.filter((word) => !savedKeys.has(savedWordKey({ word: word.word, language: reading.language }))) : [];

  return (
    <div className="flex flex-col gap-4" data-testid="words">
      <p className="text-body text-ink-2">Fota ett rum eller något annat. Jag skriver vad sakerna heter på språket du väljer, direkt i bilden. Tryck på ett ord för att se det på svenska.</p>
      <ChipRow role="radiogroup" aria-label="Språk" data-testid="words-languages">
        {wordLanguages.map((entry) => (
          <Chip key={entry} role="radio" aria-checked={language === entry} selected={language === entry} onClick={() => chooseLanguage(entry)}>
            {languageLabels[entry]}
          </Chip>
        ))}
      </ChipRow>

      {busy ? (
        <div className="flex flex-col items-center gap-3 py-6" data-testid="words-reading">
          <AiWorking label="Läser bilden …" />
          <Button variant="quiet" onClick={cancel}>
            Avbryt
          </Button>
        </div>
      ) : (
        <Button fullWidth onClick={openCamera} data-testid="words-photo-button">
          <CameraIcon size={22} />
          {reading ? "Fota något nytt" : "Fota"}
        </Button>
      )}
      {!busy && touch ? (
        <Button variant="text" fullWidth onClick={() => picker.current?.click()} data-testid="words-album">
          Välj från album
        </Button>
      ) : null}
      {error ? <Notice role="alert">{error}</Notice> : null}

      {reading && !busy ? (
        <section className="flex flex-col gap-3" aria-label="Orden i bilden">
          <LabelledPhoto reading={reading} savedKeys={savedKeys} />
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-section-label text-ink-2">
              {languageLabels[reading.language]}, {reading.words.length} ord
            </h2>
            {unsaved.length > 0 ? (
              <Button variant="compact" onClick={() => update(withSaved(saved, unsaved.map((word) => entryOf(word, reading.language))))} data-testid="words-save-all">
                Spara alla
              </Button>
            ) : null}
          </div>
          <ul className="flex flex-col rounded-lg bg-surface" data-testid="words-list">
            {reading.words.map((word) => {
              const isSaved = savedKeys.has(savedWordKey({ word: word.word, language: reading.language }));
              return (
                <li key={word.word} className="flex min-h-12 items-center gap-3 border-t border-hairline py-1 pr-1 pl-4 first:border-t-0">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-row-title text-ink">{word.word}</span>
                    <span className="block truncate text-meta text-ink-2">{word.swedish}</span>
                  </span>
                  <Chip selected={isSaved} aria-pressed={isSaved} aria-label={`${isSaved ? "Ta bort" : "Spara"} ${word.word}`} onClick={() => toggleSaved(word, reading.language)}>
                    {isSaved ? "Sparad" : "Spara"}
                  </Chip>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {saved.length > 0 ? (
        <section className="flex flex-col gap-2" aria-labelledby="words-saved-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 id="words-saved-heading" className="text-section-label text-ink-2">
              Sparade ord ({saved.length})
            </h2>
            <Button
              variant="compact"
              onClick={() =>
                requestDelete({ question: "Ta bort alla sparade ord?", detail: "Orden finns bara på den här telefonen.", onConfirm: () => update([]) })
              }
              data-testid="words-clear"
            >
              Töm listan
            </Button>
          </div>
          <ul className="flex flex-col rounded-lg bg-surface" data-testid="words-saved">
            {saved.map((entry) => (
              <li key={savedWordKey(entry)} className="flex min-h-14 items-center gap-3 border-t border-hairline py-1 pr-1 pl-4 first:border-t-0">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-row-title text-ink">{entry.word}</span>
                  <span className="block truncate text-meta text-ink-2">
                    {entry.swedish} · {isWordLanguage(entry.language) ? languageLabels[entry.language] : ""}
                  </span>
                </span>
                <TrashButton label={`Ta bort ${entry.word}`} onPress={() => update(withoutSaved(saved, entry))} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {touch ? <input ref={camera} type="file" accept="image/*" capture="environment" tabIndex={-1} aria-hidden="true" data-testid="words-camera" className="sr-only" onChange={onChosen} /> : null}
      <input ref={picker} type="file" accept="image/*" tabIndex={-1} aria-hidden="true" data-testid="words-file" className="sr-only" onChange={onChosen} />
      {dialog}
    </div>
  );
}

/** The text for a failed reading when the model could not be reached. */
export const wordsUnavailableText = errorMessages.ai_unavailable;
