"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { AiWorking } from "@/components/ai-working";
import { Button } from "@/components/button";
import { LanguageChips } from "./language-chips";
import { allItems, type Phrase, phraseRows, readExtras, readStars, writeExtras, writeStars } from "../domain/phrases";
import { PhrasesView } from "./phrases-view";
import { QuizScreen } from "./quiz-screen";
import { SpeechNote } from "./speak-button";
import { BookmarkIcon, CameraIcon, GlobeIcon, ListIcon, PenIcon, PlusIcon, SparkleIcon, SpeakerIcon, StarIcon } from "@/components/icons";
import { Group, SectionBar, Stat, Tile } from "./dashboard";
import { FieldLabel, Input } from "@/components/field";
import { Notice } from "@/components/notice";
import { useCoarsePointer } from "@/components/use-coarse-pointer";
import { postAiForm } from "@/lib/ai-client";
import { downscaleImage } from "@/lib/downscale-image";
import { maxPlacePhotoSide } from "@/lib/images";
import { useOption } from "@/lib/use-option";
import { type CardStore, migrateLooseWords, openCardStore } from "./card-store";
import { allRows, cardFrom, cleanTitle, defaultTitle, type HideMode, maxCards, maxTitleChars, newestFirst, type WordCard, type WordRow } from "../domain/cards";
import { readLanguage, type ShownWord, type WordLanguage, wordIn, writeLanguage } from "../domain/words";
import { CardView } from "./card-view";
import { CardsList } from "./cards-list";
import { LabelledPhoto } from "./photos";
import { Practice } from "./practice";
import { HideControls, WordRows } from "./word-rows";
import { WordTable } from "./word-table";

// Glosor (Tillval, off by default): take a photo of a room or anything else, and the things in it are named in all four
// languages at once, once per kind; the language chips choose which one is written right in the photo, and can be
// changed at any time without reading the photo again. A reading can be kept as a card (the photo, a title and the words); the
// cards are listed, can be opened, renamed and removed, and every word of every card is in the table, where the Swedish
// word or the word can be hidden to practise. "Öva" goes through the words one at a time. Everything is kept on this
// phone (IndexedDB); the reading is POST /api/words/read, and the photo is sent only for that.

const noopSubscribe = () => () => {};

type Tab = "start" | "photo" | "cards" | "table" | "phrases" | "quiz";
/** One photo read: its words, the title it would get as a card, and where it is in saving. */
type Reading = { id: string; blob: Blob; url: string; words: ShownWord[]; title: string; savedId: string | null; saving: boolean; saveError: string | null };

/** At most this many photos are read at once from the album. */
const maxPhotosAtOnce = 5;

const tabs: readonly Tab[] = ["start", "photo", "cards", "table", "phrases", "quiz"];
const sectionTitles: Record<Tab, string> = { start: "Start", photo: "Fota ett rum", cards: "Mina kort", table: "Glostabell", phrases: "Fraser och glosor", quiz: "Prov" };

/** The photo of a reading with its words, and what can be done with it: a title and "Spara kort". */
function ReadingResult({
  reading,
  language,
  heading,
  onTitle,
  onSave,
  persistent,
  onShowCard,
}: {
  reading: Reading;
  language: WordLanguage;
  /** "Bild 2 av 3" when several photos were read at once, else `null`. */
  heading: string | null;
  onTitle: (title: string) => void;
  onSave: () => void;
  persistent: boolean;
  onShowCard: () => void;
}) {
  const titleId = useId();
  const { title, saving, saveError } = reading;
  const [mode, setMode] = useState<HideMode>("none");
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const lines = reading.words.map((entry) => ({ key: entry.swedish, word: wordIn(entry, language) ?? "–", swedish: entry.swedish }));
  const closed = mode === "none" ? 0 : lines.filter((line) => !opened.has(line.key)).length;
  return (
    <section className="flex flex-col gap-3" aria-label={heading ? `Orden i bilden, ${heading.toLowerCase()}` : "Orden i bilden"}>
      {heading ? <h2 className="text-section-label text-ink-2">{heading}</h2> : null}
      <LabelledPhoto url={reading.url} words={reading.words} language={language} />
      {reading.savedId ? (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-mint px-4 py-2" role="status" data-testid="words-saved-note">
          <span className="text-body text-mint-ink">Sparat som kort.</span>
          <Button variant="compact" onClick={onShowCard} data-testid="words-show-card">
            Visa kortet
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2 rounded-lg bg-surface p-3">
          <FieldLabel htmlFor={titleId}>Rubrik på kortet</FieldLabel>
          <Input id={titleId} value={title} maxLength={maxTitleChars} onChange={(event) => onTitle(event.target.value)} />
          <Button variant="compact-primary" fullWidth onClick={onSave} disabled={saving} data-testid="words-save-card">
            {saving ? "Sparar …" : "Spara kort"}
          </Button>
          {saveError ? <Notice role="alert">{saveError}</Notice> : null}
          {!persistent ? <p className="text-meta text-ink-2">Den här webbläsaren sparar inte kort mellan besök (privat läge?). Kortet finns kvar tills du lämnar sidan.</p> : null}
        </div>
      )}
      <h2 className="text-section-label text-ink-2">
        {reading.words.length} ord
      </h2>
      <HideControls
        mode={mode}
        onMode={(next) => {
          setMode(next);
          setOpened(new Set());
        }}
        canRevealAll={closed > 0}
        onRevealAll={() => setOpened(new Set(lines.map((line) => line.key)))}
      />
      <WordRows lines={lines} mode={mode} opened={opened} speakLanguage={language} onOpen={(key) => setOpened((current) => new Set([...current, key]))} />
    </section>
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
  const urlsRef = useRef<string[]>([]);
  const [tab, setTabState] = useState<Tab>("start");
  const [language, setLanguage] = useState<WordLanguage>("es");
  const [store, setStore] = useState<CardStore | null>(null);
  const [cards, setCards] = useState<WordCard[]>([]);
  const [openId, setOpenIdState] = useState<string | null>(null);
  const [practice, setPracticeState] = useState<WordRow[] | null>(null);
  const [extras, setExtras] = useState<Phrase[]>([]);
  const [stars, setStars] = useState<Set<string>>(new Set());
  const [readings, setReadings] = useState<Reading[]>([]);
  const [busy, setBusy] = useState<{ at: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // What was chosen and kept last time, read after hydration only.
  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLanguage(readLanguage());
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setExtras(readExtras());
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStars(readStars());
    void (async () => {
      const opened = await openCardStore();
      try {
        await migrateLooseWords(opened);
      } catch {
        // Words that cannot be moved stay where they are, and are tried again next time.
      }
      const list = await opened.list().catch(() => []);
      if (cancelled) return;
      setStore(opened);
      setCards(newestFirst(list));
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  // Where in Språkträning we are (the tab, an open card) is in the address (?vy=kort&kort=…), and every step is a step in
  // the browser's history, so "Tillbaka" goes one step back inside Språkträning, to Start, before it leaves it.
  useEffect(() => {
    const read = () => {
      const params = new URLSearchParams(window.location.search);
      const wanted = params.get("vy");
      setTabState(tabs.includes(wanted as Tab) ? (wanted as Tab) : "start");
      setOpenIdState(params.get("kort"));
      // A practice cannot be rebuilt from the address, so stepping back to or from one leaves it.
      setPracticeState(null);
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  useEffect(
    () => () => {
      request.current?.abort();
      for (const url of urlsRef.current) URL.revokeObjectURL(url);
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
        Språkträning är avstängt. Slå på det under Inställningar, Tillval.
      </Notice>
    );
  }

  /** Moves to another view of Språkträning: the state, and a step in the history (or a replacement of the step, for Föregående/Nästa). */
  function go(next: { tab?: Tab; card?: string | null; practice?: WordRow[] | null }, mode: "push" | "replace" = "push") {
    const nextTab = next.tab ?? tab;
    const nextCard = next.card !== undefined ? next.card : openId;
    const nextPractice = next.practice !== undefined ? next.practice : practice;
    if (nextTab === tab && nextCard === openId && nextPractice === practice) return;
    setTabState(nextTab);
    setOpenIdState(nextCard);
    setPracticeState(nextPractice);
    const params = new URLSearchParams();
    if (nextTab !== "start") params.set("vy", nextTab);
    if (nextCard) params.set("kort", nextCard);
    if (nextPractice) params.set("ova", "1");
    const query = params.toString();
    const url = query ? `${window.location.pathname}?${query}` : window.location.pathname;
    if (mode === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  }
  const setTab = (next: Tab) => go({ tab: next, card: next === "cards" ? openId : null });
  const setOpenId = (id: string | null) => go({ card: id });
  const setPractice = (rows: WordRow[] | null) => go({ practice: rows });

  const wordCount = allRows(cards, language).length;
  const items = allItems(extras);

  function chooseLanguage(next: WordLanguage) {
    setLanguage(next);
    writeLanguage(next);
  }

  const patch = (id: string, change: Partial<Reading>) => setReadings((current) => current.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)));

  /**
   * Reads the photos one after the other (up to maxPhotosAtOnce), each as a reading of its own that is shown as soon as it
   * is ready. They replace the readings of before. What could not be read is said once at the end.
   */
  async function read(files: File[]) {
    const chosen = files.slice(0, maxPhotosAtOnce);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    // The reading is shown in Fota, wherever the photos were chosen.
    setTab("photo");
    setError(null);
    let made = 0;
    let problem: string | null = null;
    let replaced = false;
    try {
      for (const [index, file] of chosen.entries()) {
        setBusy({ at: index + 1, total: chosen.length });
        const small = await downscaleImage(file, { maxSide: maxPlacePhotoSide });
        if (controller.signal.aborted) return;
        if (!small.ok) {
          problem ??= small.error.message;
          continue;
        }
        const form = new FormData();
        form.set("image", small.data, "foto.jpg");
        const answer = await postAiForm<{ words: ShownWord[] }>("/api/words/read", form, controller.signal);
        if (request.current !== controller) return;
        // Stopped by "Avbryt": nothing to say.
        if (!answer.ok && answer.error === undefined) return;
        if (!answer.ok) {
          problem ??= answer.error.message;
          continue;
        }
        if (answer.data.words.length === 0) {
          problem ??= "Jag hittade inget tydligt att namnge. Prova en annan bild eller kom närmare.";
          continue;
        }
        if (!replaced) {
          for (const url of urlsRef.current) URL.revokeObjectURL(url);
          urlsRef.current = [];
        }
        const url = URL.createObjectURL(small.data);
        urlsRef.current.push(url);
        const base = defaultTitle(new Date().toISOString());
        const reading: Reading = { id: url, blob: small.data, url, words: answer.data.words, title: made === 0 ? base : `${base} (${made + 1})`, savedId: null, saving: false, saveError: null };
        const first = !replaced;
        replaced = true;
        made += 1;
        setReadings((current) => (first ? [reading] : [...current, reading]));
      }
      if (made === 0) setError(problem);
      else if (problem !== null && chosen.length > 1) setError(`${made} av ${chosen.length} bilder lästes. ${problem}`);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(null);
      }
    }
  }

  function cancel() {
    request.current?.abort();
    request.current = null;
    setBusy(null);
  }

  /** "Spara kort": the photo made smaller for keeping, with the words and the title, in the store of this phone. */
  async function saveCard(reading: Reading, kept: number): Promise<boolean> {
    if (!store || reading.savedId || reading.saving) return false;
    if (cards.length + kept >= maxCards) {
      patch(reading.id, { saveError: `Du har ${maxCards} kort. Ta bort något först.` });
      return false;
    }
    patch(reading.id, { saving: true, saveError: null });
    try {
      const small = await downscaleImage(reading.blob, { maxSide: 1280, quality: 0.72 });
      const at = new Date().toISOString();
      const card = cardFrom({ title: cleanTitle(reading.title, defaultTitle(at)), words: reading.words, at, hasPhoto: true });
      await store.save(card, small.ok ? small.data : reading.blob);
      setCards((current) => newestFirst([card, ...current]));
      patch(reading.id, { savedId: card.id, saving: false });
      return true;
    } catch {
      patch(reading.id, { saving: false, saveError: "Det gick inte att spara kortet. Försök igen." });
      return false;
    }
  }

  /** "Spara alla kort": every photo not yet kept, one after the other. */
  async function saveAll() {
    let kept = 0;
    for (const reading of readings) {
      if (reading.savedId) continue;
      if (await saveCard(reading, kept)) kept += 1;
    }
  }

  function onChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length > 0) void read(files);
  }

  const openCamera = () => (touch && camera.current ? camera : picker).current?.click();
  const openIndex = cards.findIndex((card) => card.id === openId);
  const openCard = openIndex >= 0 ? cards[openIndex]! : null;

  if (practice && store) {
    return (
      <>
        <Practice rows={practice} store={store} items={items} onExit={() => setPractice(null)} />
        <SpeechNote />
      </>
    );
  }

  const starredRows = phraseRows(
    items.filter((item) => stars.has(item.id)),
    language,
  );
  const wordRows = allRows(cards, language);
  const phraseAll = phraseRows(items.filter((item) => item.kind === "phrase"), language);
  const basicRows = phraseRows(items.filter((item) => item.kind === "word"), language);

  return (
    <div className="flex flex-col gap-4" data-testid="words">
      {tab !== "start" ? <SectionBar title={sectionTitles[tab]} onBack={() => go({ tab: "start", card: null })} /> : null}

      {tab === "start" ? (
        <div className="flex flex-col gap-4" data-testid="words-start">
          <LanguageChips language={language} onChange={chooseLanguage} />
          <div className="grid grid-cols-4 gap-2" data-testid="words-stats">
            <Stat value={wordRows.length} label="Glosor" />
            <Stat value={phraseAll.length} label="Fraser" />
            <Stat value={cards.length} label="Kort" />
            <Stat value={starredRows.length} label="Stjärnor" />
          </div>
          <Group title="Träna">
            <Tile
              icon={<SparkleIcon size={20} />}
              label="Öva glosor"
              meta={wordRows.length > 0 ? `${wordRows.length} ord` : "Inga än"}
              disabled={wordRows.length === 0 || !store}
              onClick={() => setPractice(wordRows)}
              testId="start-practice-words"
            />
            <Tile icon={<SpeakerIcon size={20} />} label="Öva fraser" meta={`${phraseAll.length} fraser`} tone="sky" onClick={() => setTab("phrases")} testId="start-practice-phrases" />
            {starredRows.length > 0 ? (
              <Tile icon={<StarIcon size={20} />} label="Mina stjärnor" meta={`${starredRows.length} st`} tone="sand" disabled={!store} onClick={() => setPractice(starredRows)} testId="start-practice-starred" />
            ) : null}
            <Tile icon={<PenIcon size={20} />} label="Gör ett prov" meta="Frågor, poäng och betyg" tone="sand" onClick={() => setTab("quiz")} testId="start-quiz" />
          </Group>
          <Group title="Lägg till">
            <Tile icon={<CameraIcon size={20} />} label="Fota ett rum" meta="Glosor ur en bild" onClick={() => setTab("photo")} testId="start-add-photo" />
            <Tile icon={<PlusIcon size={20} />} label="Hämta fler" meta="Nya fraser och glosor" tone="sky" onClick={() => setTab("phrases")} testId="start-add-more" />
          </Group>
          <Group title="Bläddra" columns={3}>
            <Tile icon={<BookmarkIcon size={20} />} label="Kort" meta={`${cards.length}`} onClick={() => go({ tab: "cards", card: null })} testId="words-tab-cards" />
            <Tile icon={<ListIcon size={20} />} label="Tabell" meta={`${wordCount}`} tone="sky" onClick={() => go({ tab: "table", card: null })} testId="words-tab-table" />
            <Tile icon={<GlobeIcon size={20} />} label="Fraser" meta={`${phraseAll.length + basicRows.length}`} tone="sand" onClick={() => go({ tab: "phrases", card: null })} testId="words-tab-phrases" />
          </Group>
          <p className="text-meta text-ink-3">Förrådskort blir glosor: öppna kortet i Förråd, tryck på ⋯ och välj Använd i Språkträning.</p>
        </div>
      ) : null}

      {tab === "photo" ? (
        <>
          <p className="text-body text-ink-2">Fota ett rum eller något annat. Jag skriver vad sakerna heter på alla fyra språken. Välj vilket du vill se i bilden, och byt när du vill. Tryck på ett ord för att se det på svenska.</p>
          <LanguageChips language={language} onChange={chooseLanguage} />
          {busy ? (
            <div className="flex flex-col items-center gap-3 py-6" data-testid="words-reading">
              <AiWorking label={busy.total > 1 ? `Läser bild ${busy.at} av ${busy.total} …` : "Läser bilden …"} />
              <Button variant="quiet" onClick={cancel}>
                Avbryt
              </Button>
            </div>
          ) : (
            <Button variant="compact-primary" fullWidth onClick={openCamera} data-testid="words-photo-button">
              <CameraIcon size={22} />
              {readings.length > 0 ? "Fota något nytt" : "Fota"}
            </Button>
          )}
          {!busy && touch ? (
            <Button variant="compact" fullWidth onClick={() => picker.current?.click()} data-testid="words-album">
              Välj från album (flera går bra)
            </Button>
          ) : null}
          {error ? <Notice role="alert">{error}</Notice> : null}
          {!busy && readings.filter((entry) => !entry.savedId).length > 1 ? (
            <Button variant="compact" fullWidth onClick={() => void saveAll()} data-testid="words-save-all">
              Spara alla kort ({readings.filter((entry) => !entry.savedId).length})
            </Button>
          ) : null}
          {!busy
            ? readings.map((reading, index) => (
                <ReadingResult
                  key={reading.id}
                  reading={reading}
                  language={language}
                  heading={readings.length > 1 ? `Bild ${index + 1} av ${readings.length}` : null}
                  onTitle={(title) => patch(reading.id, { title })}
                  onSave={() => void saveCard(reading, 0)}
                  persistent={store?.persistent ?? true}
                  onShowCard={() => {
                    go({ tab: "cards", card: reading.savedId });
                  }}
                />
              ))
            : null}
        </>
      ) : null}

      {tab === "cards" && store ? (
        openCard ? (
          <CardView
            key={openCard.id}
            card={openCard}
            store={store}
            language={language}
            onLanguage={chooseLanguage}
            position={{ index: openIndex, total: cards.length }}
            onPrev={openIndex > 0 ? () => go({ card: cards[openIndex - 1]!.id }, "replace") : null}
            onNext={openIndex < cards.length - 1 ? () => go({ card: cards[openIndex + 1]!.id }, "replace") : null}
            onBack={() => setOpenId(null)}
            onChanged={(next) => setCards((current) => current.map((card) => (card.id === next.id ? next : card)))}
            onDeleted={(id) => {
              setCards((current) => current.filter((card) => card.id !== id));
              setOpenId(null);
            }}
            onPractice={setPractice}
          />
        ) : (
          <CardsList cards={cards} store={store} language={language} onOpen={setOpenId} onPractice={setPractice} />
        )
      ) : null}

      {tab === "table" && store ? <WordTable cards={cards} language={language} onLanguage={chooseLanguage} onPractice={setPractice} /> : null}

      {tab === "quiz" && store ? (
        <QuizScreen
          key={language}
          language={language}
          onLanguage={chooseLanguage}
          sources={[
            { id: "words", label: "Mina glosor", rows: wordRows },
            { id: "stars", label: "Mina stjärnor", rows: starredRows },
            { id: "phrases", label: "Fraser", rows: phraseRows(items.filter((item) => item.kind === "phrase"), language) },
            { id: "basics", label: "Vanliga glosor", rows: phraseRows(items.filter((item) => item.kind === "word"), language) },
          ]}
          onPractice={setPractice}
          onExit={() => setTab("start")}
        />
      ) : null}

      {tab === "phrases" && store ? (
        <PhrasesView
          items={items}
          extras={extras}
          onExtras={(next) => {
            setExtras(next);
            writeExtras(next);
          }}
          stars={stars}
          onStars={(next) => {
            setStars(next);
            writeStars(next);
          }}
          cardWords={cards.flatMap((card) => card.words.map((entry) => entry.swedish))}
          language={language}
          onLanguage={chooseLanguage}
          onPractice={setPractice}
        />
      ) : null}

      <SpeechNote />

      {store && !store.persistent && tab !== "photo" ? <p className="text-meta text-ink-2">Den här webbläsaren sparar inte kort mellan besök (privat läge?).</p> : null}

      {touch ? <input ref={camera} type="file" accept="image/*" capture="environment" tabIndex={-1} aria-hidden="true" data-testid="words-camera" className="sr-only" onChange={onChosen} /> : null}
      <input ref={picker} type="file" accept="image/*" multiple tabIndex={-1} aria-hidden="true" data-testid="words-file" className="sr-only" onChange={onChosen} />
    </div>
  );
}
