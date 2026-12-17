import { cardFrom, newestFirst, normalizeCard, type WordCard } from "../domain/cards";
import { languageLabels, readSavedWords, wordLanguages, writeSavedWords } from "../domain/words";

// Where the cards are kept: IndexedDB on this phone (a photo is far too big for localStorage). Two object stores, the
// cards without their photos and the photos by card id, so listing the cards never reads a photo. When IndexedDB is not
// there or is blocked (a private window), the cards live in memory until the page is left, and `persistent` says so.

export type CardStore = {
  /** False when the cards are only kept until the page is left. */
  persistent: boolean;
  list(): Promise<WordCard[]>;
  /** Adds or replaces a card, and its photo (`null` keeps no photo). */
  save(card: WordCard, photo: Blob | null): Promise<void>;
  /** Changes a card's own fields (title, words); its photo stays. */
  update(card: WordCard): Promise<void>;
  photo(id: string): Promise<Blob | null>;
  remove(id: string): Promise<void>;
};

/** A store in memory: the fallback, and what the tests use. */
export function createMemoryStore(persistent = false): CardStore {
  const cards = new Map<string, WordCard>();
  const photos = new Map<string, Blob>();
  return {
    persistent,
    async list() {
      return newestFirst([...cards.values()].map((card) => structuredClone(card)));
    },
    async save(card, photo) {
      cards.set(card.id, structuredClone({ ...card, hasPhoto: photo !== null }));
      if (photo) photos.set(card.id, photo);
      else photos.delete(card.id);
    },
    async update(card) {
      const have = cards.get(card.id);
      if (have) cards.set(card.id, structuredClone({ ...card, hasPhoto: have.hasPhoto }));
    },
    async photo(id) {
      return photos.get(id) ?? null;
    },
    async remove(id) {
      cards.delete(id);
      photos.delete(id);
    },
  };
}

const dbName = "livskoll-words";
const cardsStore = "cards";
const photosStore = "photos";

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("indexeddb"));
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("indexeddb"));
    tx.onabort = () => reject(tx.error ?? new Error("indexeddb"));
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(dbName, 1);
    opening.onupgradeneeded = () => {
      const db = opening.result;
      if (!db.objectStoreNames.contains(cardsStore)) db.createObjectStore(cardsStore, { keyPath: "id" });
      if (!db.objectStoreNames.contains(photosStore)) db.createObjectStore(photosStore);
    };
    opening.onsuccess = () => resolve(opening.result);
    opening.onerror = () => reject(opening.error ?? new Error("indexeddb"));
    opening.onblocked = () => reject(new Error("indexeddb blocked"));
  });
}

function createIdbStore(db: IDBDatabase): CardStore {
  return {
    persistent: true,
    async list() {
      const all = await request<unknown[]>(db.transaction(cardsStore, "readonly").objectStore(cardsStore).getAll());
      // Cards kept by the first version (one language) are read in today's shape.
      return newestFirst(all.map(normalizeCard).filter((card): card is WordCard => card !== null));
    },
    async save(card, photo) {
      const tx = db.transaction([cardsStore, photosStore], "readwrite");
      tx.objectStore(cardsStore).put({ ...card, hasPhoto: photo !== null });
      if (photo) tx.objectStore(photosStore).put(photo, card.id);
      else tx.objectStore(photosStore).delete(card.id);
      await done(tx);
    },
    async update(card) {
      const tx = db.transaction(cardsStore, "readwrite");
      const store = tx.objectStore(cardsStore);
      const have = await request<{ hasPhoto?: boolean } | undefined>(store.get(card.id));
      if (have) store.put({ ...card, hasPhoto: have.hasPhoto === true });
      await done(tx);
    },
    async photo(id) {
      const found = await request<Blob | undefined>(db.transaction(photosStore, "readonly").objectStore(photosStore).get(id));
      return found ?? null;
    },
    async remove(id) {
      const tx = db.transaction([cardsStore, photosStore], "readwrite");
      tx.objectStore(cardsStore).delete(id);
      tx.objectStore(photosStore).delete(id);
      await done(tx);
    },
  };
}

let opened: Promise<CardStore> | null = null;

/** The store of this phone: IndexedDB, or memory when that is not there. Opened once per page. */
export function openCardStore(): Promise<CardStore> {
  if (!opened) {
    opened = (async () => {
      try {
        if (typeof indexedDB === "undefined") return createMemoryStore();
        return createIdbStore(await openDb());
      } catch {
        return createMemoryStore();
      }
    })();
  }
  return opened;
}

/** For tests: forget the opened store. */
export function resetCardStore() {
  opened = null;
}

/**
 * Words saved one by one before there were cards (the first version of Glosor kept a plain list in localStorage) become
 * cards of their own, one per language, without a photo; the old list is then cleared. Returns the cards made.
 */
export async function migrateLooseWords(store: CardStore, at: string = new Date().toISOString()): Promise<WordCard[]> {
  const loose = readSavedWords();
  if (loose.length === 0) return [];
  const made: WordCard[] = [];
  for (const language of wordLanguages) {
    const words = loose.filter((entry) => entry.language === language);
    if (words.length === 0) continue;
    const card = cardFrom({
      title: `Sparade ord, ${languageLabels[language].toLowerCase()}`,
      words: words.map((entry) => ({ swedish: entry.swedish, words: { [language]: entry.word }, box: null })),
      at,
      hasPhoto: false,
    });
    await store.save(card, null);
    made.push(card);
  }
  writeSavedWords([]);
  return made;
}
