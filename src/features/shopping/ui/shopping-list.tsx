"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, type RefObject, Suspense, use, useEffect, useId, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { Button, buttonClasses } from "@/components/button";
import { CategoryHeader } from "@/components/category-header";
import { Avatar } from "@/components/app-shell/avatar";
import { CheckCircle } from "@/components/check-circle";
import { cx } from "@/components/cx";
import { EmptyState } from "@/components/empty-state";
import { Chip, ChipRow } from "@/components/chip";
import { FixedAction } from "@/components/fixed-action";
import type { SearchIngredients } from "@/components/ingredient-picker";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { OfferTag } from "@/components/offer-tag";
import type { OfferTagData } from "@/lib/offer-tag";
import { StarIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { useToast } from "@/components/toast";
import { SwipeRow } from "@/components/swipe-row";
import { useConfirmDelete } from "@/components/confirm-delete";
import type { Category } from "@/features/catalog";
import { initialOf } from "@/features/household";
import { type SelectedSite, shownSiteName, staplesFooterText } from "@/features/pantry";
import type { Store } from "@/features/settings";
import { errorMessages, fail, ok, type Result } from "@/lib/errors";
import { newsKey } from "@/lib/news";
import { noteOwnNews } from "@/lib/news-client";
import { setChecked } from "../actions/set-checked";
import { setFlagged } from "../actions/set-flagged";
import { flagLabel } from "../domain/flag";
import type { CheckChange } from "../domain/check";
import type { ShoppingLine } from "../domain/compute-list";
import { lineDetailByText, markLabel, noMarks, shownMark, type LineMarks } from "../domain/line-marks";
import { isNewLine, noAddedAt, type LineAddedAt } from "../domain/line-news";
import { splitOfferNote } from "../domain/offer-note";
import {
  filterEmptyText,
  LIST_FILTERS,
  type ListFilter,
  listFilterLabels,
  listFilterParam,
  matchesListFilter,
} from "../domain/list-filter";
import { exportableLines } from "../domain/export-basket";
import {
  allInStockText,
  backOnListAnnouncement,
  basketText,
  basketToggleText,
  checkLabel,
  missingText,
  emptyPlanText,
  groupByCategory,
  inBasketAnnouncement,
  itemsLeft,
  lineAmountText,
  lineMetaText,
  lineName,
  pantryUnreadText,
  checksUnreadText,
  offlineChecksText,
  hiddenLinesButtonText,
  progressText,
  recountedText,
  sendButtonText,
  shareButtonText,
  siteRecountedText,
  skippedDishesText,
} from "../domain/list-text";
import { useAddItemSheet } from "./add-item";
import { CustomItemSheet } from "./custom-item-sheet";
import { existingLinesOf } from "../domain/list-import";
import type { MatchNames } from "./list-import";
import { HiddenLinesSheet } from "./hidden-lines-sheet";
import { UnpackSheet } from "./unpack-sheet";
import { LineDetailSheet } from "./line-detail-sheet";
import { useLineRemoval } from "./line-removal";
import { useOwnChanges } from "./own-changes";
import { openSettingsText, type ProductChoice } from "../domain/product-choice";
import { canPutInPantry } from "../domain/put-in-pantry";
import { checkId, mergeQueued, outcomeOf, type SendOutcome } from "./offline-checks";
import { PutInPantryButton, usePutInPantry } from "./put-in-pantry";
import { ExportSheet, useSendBasket } from "./send-basket";
import { StepsSheet } from "./steps-sheet";
import { useOfflineChecks } from "./use-offline-checks";

// Inköpslista (FR-15, UX-DR9; the new look of Story 11.4, FR-43): the current
// plan's name and number of dishes under the title, then the progress row
// ("8 varor kvar" and "6 av 14 i korgen"), then the lines not
// checked off per display category (catalog.displayCategory, as in
// Matvaror), each with its round check, its name with the amount after it
// ("Mjöl 2 dl (hemma: 1 kg)"), the line under it (the dishes with " · ",
// "Egen vara", or "Saknas i Matvaror" for a vague line) and the selected
// store's product choice as a chip. The list is counted on the server every
// time it is read; when it changes while it is open, a live region says so.
// A check is saved with setChecked (FR-16) and moves the line at once to
// "I korgen" at the bottom, which is folded: the basket row "6 varor i
// korgen" with "Visa" opens it, and a check there puts the line back. A
// second live region says "Citron i korgen." or "Citron tillbaka på
// listan.", and focus moves to the next line's check. The round "+" at the
// bottom right on a phone (the header's "+" on a desktop) adds Pontus's own
// item (FR-17); the chips Egna and Till rätter filter the lines. A tap on a line's name
// opens Listpostdetalj (Story 3.6), where Pontus corrects a recipe line's
// amount or changes an own item; a swipe to the left removes a line (an own
// item) or hides it (a recipe line), with "Ångra" in the short confirmation.
// "Dolda varor (N)" under the list shows the hidden lines, with "Visa igen".
// The detail of a line with a catalog ingredient shows the selected store's
// product choice for it, and its button replaces the detail with the sheet
// Produktval (Story 7.2); the choices sit beside the list and never change
// its count. Pinned above the tab bar: "Kopiera till ICA-varukorgen" (named after the
// store's chain; it copies the basket export of the lines as shown, Story
// 7.3) while there is something to send, and "Lägg till i Matvaror" beside it while
// a line is checked off, which puts every checked line in the pantry and
// takes it off the list (Story 3.7).

export type ShoppingListProps = {
  /**
   * The current plan, or `null` when there is none. `dishCount` is the dishes
   * the list is counted from; `skippedCount` those left out because their
   * recipe is deleted.
   */
  plan: {
    /** The plan the list is counted for; checks are saved on it. */
    id: string;
    name: string;
    dishCount: number;
    skippedCount: number;
    dishTitles: Readonly<Record<string, string>>;
  } | null;
  /** computeList's lines, sorted by section and name. */
  lines: readonly ShoppingLine[];
  /** The lines Pontus has hidden, as counted without being hidden (Dolda varor, Story 3.6). */
  hiddenLines?: readonly ShoppingLine[];
  /** The pantry could not be read, so nothing is taken off. */
  pantryUnavailable: boolean;
  /**
   * How many recipe lines were left out as the household's Basvaror: then a
   * small footer says "Basvaror räknas inte med · Ändra", which opens them in
   * Inställningar. Nothing when none were.
   */
  staplesSkipped?: number;
  /** The checks could not be read: no line is shown checked, and checking is off. */
  checksUnavailable?: boolean;
  /**
   * Checks of lines no longer on the list that an interrupted "Lägg i
   * förrådet" put in the pantry (Story 3.7): the button shows to clear them.
   */
  pendingClear?: number;
  /**
   * Searches the catalog for the suggestions in Lägg till vara
   * (catalog.searchIngredients, passed down from the page, AD-1). Without
   * it, the sheet suggests nothing.
   */
  searchIngredients?: SearchIngredients;
  /**
   * "Fota en lista" and "Klistra in en lista" in Lägg till vara: the catalog's match of names (catalog.matchIngredientNames,
   * passed down from the page, AD-1). Without it the rows of a list are added without a catalog link.
   */
  matchNames?: MatchNames;
  /**
   * Story 17.9: Lägg till vara is open from the start, with focus in the field (the quick-add
   * address). Only without an AddItemProvider; the provider opens it on the page.
   */
  openAddOnStart?: boolean;
  /** The filter the address asked for (`?visa=egna`), or `null` for every line. */
  filter?: ListFilter | null;
  /** The selected store (Story 7.2), as the list was read; `null` when none is selected. */
  store?: Store | null;
  /** The store could not be read: the export says so. */
  storeUnavailable?: boolean;
  /** The store's product choices by catalog ingredient id. */
  productChoices?: Readonly<Record<string, ProductChoice>>;
  /**
   * The place the list is counted against (getShoppingList, AD-24); "Lägg i
   * förrådet" puts the items there. `null` when there is none or it could not
   * be read: then the place selected when Pontus taps. Data for the list's
   * texts too (Story 8.5): the empty list names it with more than one place,
   * and a list counted against another place says so. The line "Lager:
   * Stugan" and "Byt" are the page's (pantry/ui ListSiteLine, AD-24).
   */
  site?: SelectedSite | null;
  /**
   * Whether a list now counted against `siteId` comes from a switch made in
   * the list's own sheet (the page has it from ListSiteLine): then it is not
   * announced, since the switch's confirmation says so. Asked once, when the
   * place changes; asking settles it. Without it, every switch is announced.
   */
  isQuietSwitch?: (siteId: string | null) => boolean;
  /**
   * Told whether the list is saving something ("Lägg till i Matvaror", or a check
   * on its way), so the page can let "Byt" wait.
   */
  onBusyChange?: (busy: boolean) => void;
  /**
   * Told whether the list is offline or queued checks wait (Story 17.8), so the
   * page stops reading itself again until the connection is back (Story 17.12).
   */
  onOfflineChange?: (offline: boolean) => void;
  /** Whose queue of offline checks this is (Story 17.8); without it the queue lives in this tab only. */
  userId?: string | null;
  /** The empty list without dishes (Story 3.10): its text and a way on, e.g. to the week that has dishes. */
  empty?: { text: string; action: ReactNode };
  /**
   * The selected store's offers this week as tags by catalog ingredient (read after the list is shown, so nothing waits
   * for it), or `null` when they cannot be read: no tags then. A line with the ingredient shows its tag after the name.
   */
  offerTags?: Promise<Readonly<Record<string, OfferTagData>> | null>;
  /** The choices could not be read (the export then says so). */
  productChoicesUnavailable?: boolean;
  /** The catalog ingredients whose stored choice cannot be read (the export then says so). */
  unreadableChoices?: readonly string[];
  /** Story 21.3: the lines someone else in the household checked off or added. */
  marks?: LineMarks;
  /** When each line came onto the list (line-news.ts), for its "Ny". */
  addedAt?: LineAddedAt;
  /** The server's now (ISO 8601) that "Ny" is counted against; without it no line is new. */
  now?: string | null;
};

/** How long an announcement stays in the live region before it is cleared. */
export const announcementMs = 5000;

/**
 * After a check moved a line away, a click from a fresh press of a finger,
 * pen or mouse (or the second click of a double click) on another line's
 * check within this time is taken as the second half of a double tap, which
 * would land on the line that moved up under the pointer, and is ignored.
 * Keys, and activations without a pointer press (VoiceOver, Voice Control,
 * Switch Control), are never ignored. The same limit as the bin (11.1).
 */
export const doubleTapGuardMs = 400;

/** How long an ignored tap's check shows its cue. */
const ignoredCueMs = 400;

/**
 * Everything a line shows, so any visible change counts as a recount; except
 * what Pontus does: its check, which the check itself reads out, their
 * own items, which they add, change and remove, and the lines they are
 * removing, putting back, correcting or showing again (`touched`, by
 * `${planId} ${key}`, until the server's list shows the change).
 */
function signatureOf(lines: readonly ShoppingLine[], planId: string | null, touched: ReadonlySet<string>): string {
  return JSON.stringify(
    lines.filter((line) => !line.isCustom && !touched.has(`${planId} ${line.key}`)).map((line) => [
      line.key,
      line.label,
      line.amount,
      line.computedAmount ?? null,
      line.computedChanged ?? false,
      line.unit,
      line.pantryNote ?? null,
      line.isVague,
      line.origins,
      line.multiplier ?? null,
    ]),
  );
}

/**
 * Announces "Inköpslistan är omräknad. N varor kvar." when the lines change
 * while the list is shown, and clears the text again after announcementMs and
 * when the list is hidden. The list as it is when it is shown (on first load,
 * or when Pontus comes back to the tab, since Next keeps the page mounted but
 * hidden) is never announced.
 *
 * A list counted against another place than the one shown last (Story 8.5)
 * says "Listan räknas nu mot Hemma. N varor kvar." (with more than one
 * place; else the recount text when the lines changed), unless the switch
 * was made from the list's own sheet (`isQuietSwitch`): its confirmation
 * ("Listan räknas nu mot Stugan.") says so, and a screen reader hears one
 * text, not two. That silence holds for the one render where the place
 * changes; the next recount on the new place is announced as before.
 */
function useRecountAnnouncement(
  lines: readonly ShoppingLine[],
  planId: string | null,
  touched: ReadonlySet<string>,
  site: SelectedSite | null,
  isQuietSwitch: ((siteId: string | null) => boolean) | undefined,
): { text: string; count: number } {
  const siteId = site?.id ?? null;
  const siteName = shownSiteName(site);
  const latest = useRef({ lines, touched, siteId });
  /**
   * The lines last shown, the lines touched then and the place they were
   * counted against; `null` while the page is hidden. A line touched then or
   * now is left out of both sides, so a line that stops being touched is
   * never announced.
   */
  const shown = useRef<{ lines: readonly ShoppingLine[]; touched: ReadonlySet<string>; siteId: string | null } | null>(
    null,
  );
  const [announcement, setAnnouncement] = useState({ text: "", count: 0 });
  const left = itemsLeft(lines);

  useEffect(() => {
    latest.current = { lines, touched, siteId };
  });

  // Runs when the list is shown, and its cleanup when it is hidden.
  useEffect(() => {
    shown.current = latest.current;
    return () => {
      shown.current = null;
      setAnnouncement((before) => (before.text ? { ...before, text: "" } : before));
    };
  }, []);

  useEffect(() => {
    const before = shown.current;
    if (before === null) return;
    const either = new Set([...before.touched, ...touched]);
    const recounted = signatureOf(before.lines, planId, either) !== signatureOf(lines, planId, either);
    let text: string | null = null;
    if (before.siteId !== siteId) {
      // Another place: said by the sheet's confirmation when the switch was made there.
      if (!isQuietSwitch?.(siteId)) {
        if (siteName !== null) text = siteRecountedText(siteName, left);
        else if (recounted) text = recountedText(left);
      }
    } else if (recounted) {
      text = recountedText(left);
    }
    if (text !== null) {
      const said = text;
      // A new count each time, so the same text is announced again.
      setAnnouncement((previous) => ({ text: said, count: previous.count + 1 }));
    }
    shown.current = { lines, touched, siteId };
  }, [lines, left, planId, touched, siteId, siteName, isQuietSwitch]);

  useEffect(() => {
    if (!announcement.text) return;
    const { count } = announcement;
    const timer = setTimeout(
      () => setAnnouncement((before) => (before.count === count ? { ...before, text: "" } : before)),
      announcementMs,
    );
    return () => clearTimeout(timer);
  }, [announcement]);

  return announcement;
}

/** How long a check waits for the server before it counts as not saved. */
export const checkTimeoutMs = 15_000;

/** What a write of a check came back with; `lost` when there was no answer in time, or none at all. */
type Answer = { result: Result<CheckChange>; lost: boolean };

/** setChecked, or a failure when it throws or gives no answer within checkTimeoutMs. */
async function answerOf(change: CheckChange): Promise<Answer> {
  // Story 23.1: a line this device checks off is never news on its own badge.
  if (change.checked) noteOwnNews(newsKey.check(change.key));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<Answer>((resolve) => {
    timer = setTimeout(() => resolve({ result: fail("shopping_check_failed"), lost: true }), checkTimeoutMs);
  });
  try {
    return await Promise.race([
      setChecked(change).then(
        (result): Answer => ({ result, lost: false }),
        (): Answer => ({ result: fail("shopping_check_failed"), lost: true }),
      ),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** A queued check sent when the connection is back, as an outcome for the queue. */
async function sendQueued(change: CheckChange): Promise<SendOutcome> {
  const { result, lost } = await answerOf(change);
  if (lost) return outcomeOf("lost");
  return outcomeOf(result.ok ? { ok: true } : { ok: false, code: result.error.code });
}

/** A line's check writes during a burst of taps. */
type CheckWrites = {
  /** The latest state tapped. */
  wanted: boolean;
  /** The state the burst last sent, or `null` before the first write. */
  sent: boolean | null;
  /** The answer to that write. */
  last: Answer | null;
  /** Writes queued and not yet done. */
  pending: number;
  /** The last queued write; the next waits for it. */
  chain: Promise<void>;
};

/** A failed check's notice; a new `id` per failure, so the same text is announced again. */
type CheckNotice = { text: string; id: number; key: string };


/**
 * The checks as shown, by checkId: the server's, with the taps not yet saved
 * on top (useOptimistic). `toggle` saves a line's check with setChecked, one
 * write at a time per line, so a quick series of taps ends with the last
 * state saved. A failure, or no answer within checkTimeoutMs, puts the check
 * back and gives `notice`, which goes when the same line is saved later or
 * the list is hidden; `shopping_plan_changed` and a lost answer also read
 * the list again. An answer for a plan the list no longer shows is ignored.
 * `onSettled` hears how the latest tap of a line ended (`saved` or not), so
 * the list can say so when the line goes back.
 *
 * Story 17.8: with no connection (or no answer), the check is queued in the
 * browser instead (useOfflineChecks), shown as checked on top of the server's
 * lines, and sent in order when the connection is back; `offline` then gives
 * the calm line, and no failure notice is made.
 */
function useChecks(
  userId: string | null,
  planId: string | null,
  lines: readonly ShoppingLine[],
  onSettled?: (key: string, checked: boolean, saved: boolean) => void,
) {
  const router = useRouter();
  const settled = useRef(onSettled);
  useEffect(() => {
    settled.current = onSettled;
  });
  const offline = useOfflineChecks(userId, planId, lines, sendQueued);
  const { queue } = offline;
  const saved = useMemo(
    () => Object.fromEntries(mergeQueued(lines, queue, planId).map((line) => [checkId(planId, line.key), line.checked])),
    [planId, lines, queue],
  );
  const [checks, showCheck] = useOptimistic(saved, (state: Record<string, boolean>, change: { id: string; checked: boolean }) => ({
    ...state,
    [change.id]: change.checked,
  }));
  const [transitionPending, startTransition] = useTransition();
  /** The number of the latest tap per checkId, so only its failure is reported. */
  const latestTap = useRef(new Map<string, number>());
  /** Per checkId, the writes of a burst of taps, one at a time; see save. */
  const writes = useRef(new Map<string, CheckWrites>());
  /** The plan the list shows now, for code that runs after an await. */
  const shownPlan = useRef(planId);
  useEffect(() => {
    shownPlan.current = planId;
  }, [planId]);
  const [notice, setNotice] = useState<CheckNotice | null>(null);
  /** Taps whose save has not answered yet; "Lägg till i Matvaror" waits for them, so the server sees the checks shown. */
  const [saving, setSaving] = useState(0);
  const nextNotice = useRef(0);

  // The notice belongs to what Pontus just did: it goes when the list is hidden.
  useEffect(() => () => setNotice(null), []);

  /**
   * Saves the line's latest state after any write of it already on its way.
   * A write whose state an earlier write of the same burst already saved is
   * skipped. Resolves with the answer to the write that saved (or tried) the
   * latest state.
   */
  function save(change: CheckChange): Promise<Answer> {
    const id = checkId(change.planId, change.key);
    let write = writes.current.get(id);
    if (!write) {
      write = { wanted: change.checked, sent: null, last: null, pending: 0, chain: Promise.resolve() };
      writes.current.set(id, write);
    }
    const current = write;
    current.wanted = change.checked;
    current.pending += 1;
    const link = current.chain.then(async () => {
      try {
        if (current.sent === current.wanted && current.last?.result.ok) return;
        const checked = current.wanted;
        current.last = await answerOf({ ...change, checked });
        current.sent = checked;
      } finally {
        current.pending -= 1;
        // The burst is over: the next tap starts a new one, which always writes.
        if (current.pending === 0) writes.current.delete(id);
      }
    });
    current.chain = link;
    return link.then(() => current.last ?? { result: fail("shopping_check_failed"), lost: false });
  }

  function toggle(key: string, checked: boolean) {
    // Without a plan only an own item has a check (its key starts with `c:`).
    if (planId === null && !key.startsWith("c:")) return;
    const id = checkId(planId, key);
    const tap = (latestTap.current.get(id) ?? 0) + 1;
    latestTap.current.set(id, tap);
    // No connection, or an older check of the line still waits: queue it, so the order holds.
    const queueNow = offline.shouldQueue(planId, key);
    setSaving((count) => count + 1);
    startTransition(async () => {
      showCheck({ id, checked });
      if (queueNow) {
        offline.enqueue({ planId, key, checked });
        setSaving((count) => count - 1);
        setNotice((before) => (before?.key === key ? null : before));
        settled.current?.(key, checked, true);
        return;
      }
      const { result, lost } = await save({ planId, key, checked });
      setSaving((count) => count - 1);
      if (latestTap.current.get(id) !== tap || shownPlan.current !== planId) return;
      if (lost) {
        // No answer: kept and sent when the connection is back.
        offline.enqueue({ planId, key, checked });
        setNotice((before) => (before?.key === key ? null : before));
        settled.current?.(key, checked, true);
        return;
      }
      if (result.ok) {
        setNotice((before) => (before?.key === key ? null : before));
        settled.current?.(key, checked, true);
        return;
      }
      if (result.error.code === "unauthorized") {
        router.refresh();
        return;
      }
      settled.current?.(key, checked, false);
      nextNotice.current += 1;
      setNotice({ text: result.error.message, id: nextNotice.current, key });
      if (result.error.code === "shopping_plan_changed") router.refresh();
    });
  }

  // `settling` until every save has answered and the list shows the server's checks again.
  return { checks, toggle, notice, offline: offline.offline, saving: saving > 0, settling: saving > 0 || transitionPending };
}

/** How long a move's announcement waits after focus has moved, so VoiceOver reads both the new focus and the text. */
export const moveAnnouncementDelayMs = 150;

/**
 * What a check that moved a line says ("Citron i korgen."), in a live region
 * of its own beside the recount's, moveAnnouncementDelayMs after the move. A
 * new count each time, so the same text is announced again; a newer text
 * replaces one still waiting. Cleared after announcementMs and when the list
 * is hidden.
 */
function useMoveAnnouncement() {
  const [announcement, setAnnouncement] = useState({ text: "", count: 0 });
  const waiting = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      clearTimeout(waiting.current);
      setAnnouncement((before) => (before.text ? { ...before, text: "" } : before));
    },
    [],
  );
  useEffect(() => {
    if (!announcement.text) return;
    const { count } = announcement;
    const timer = setTimeout(
      () => setAnnouncement((before) => (before.count === count ? { ...before, text: "" } : before)),
      announcementMs,
    );
    return () => clearTimeout(timer);
  }, [announcement]);
  const announce = (text: string) => {
    clearTimeout(waiting.current);
    waiting.current = setTimeout(
      () => setAnnouncement((before) => ({ text, count: before.count + 1 })),
      moveAnnouncementDelayMs,
    );
  };
  return { announcement, announce };
}

/** Where focus goes after a check moved a line: a line's check, or the basket row's "Visa". */
type FocusTarget = { kind: "check"; key: string } | { kind: "basket-toggle" };
/** Where a line's check is looked for: among the lines left, or in I korgen. */
type FocusArea = "list" | "basket";

/** The element a focus target stands for, if it is shown: a check only inside `area`. */
function focusElement(root: HTMLElement | null, target: FocusTarget, area: FocusArea): HTMLElement | null {
  if (!root) return null;
  if (target.kind === "basket-toggle") return root.querySelector<HTMLElement>("[data-basket-toggle]");
  const container = root.querySelector<HTMLElement>(area === "list" ? "[data-list-lines]" : "[data-testid=basket]");
  const row = [...(container?.querySelectorAll<HTMLElement>("[data-line-key]") ?? [])].find(
    (element) => element.dataset.lineKey === target.key,
  );
  return row?.querySelector<HTMLElement>("[role=checkbox]:not([disabled])") ?? null;
}

/**
 * Moves focus without scrolling the page under a finger; from the keyboard
 * the element is scrolled into view only as far as needed, and the page's
 * scroll-padding (FixedAction) keeps it above the fixed buttons.
 */
function moveFocus(element: HTMLElement, viaPointer: boolean) {
  element.focus({ preventScroll: true });
  if (!viaPointer) element.scrollIntoView?.({ block: "nearest" });
}

/** How long after a pointer went down its click still counts as that press (a VoiceOver or Switch Control activation has none). */
const pressFreshMs = 1000;

/** No hidden lines: for a list rendered without them. */
const noLines: readonly ShoppingLine[] = [];

/** No suggestions: for a list rendered without the catalog's search. */
const noSuggestions: SearchIngredients = async () => ok([]);

/** No product choices: for a list rendered without them. */
const noChoices: Readonly<Record<string, ProductChoice>> = {};
const noUnreadable: readonly string[] = [];

/** Waits for the page's offers under Suspense, so only this renders late; hands the tags on. */
function OfferTagsLoader({ promise, onLoaded }: { promise: Promise<Readonly<Record<string, OfferTagData>> | null>; onLoaded: (tags: Readonly<Record<string, OfferTagData>> | null) => void }) {
  const tags = use(promise);
  useEffect(() => onLoaded(tags), [tags, onLoaded]);
  return null;
}

/** The "+" that shows: the header's (UX-07). */
function visibleAddButton(): HTMLElement | undefined {
  const buttons = [...document.querySelectorAll<HTMLElement>("[data-add-custom-item]")];
  return buttons.find((button) => (typeof button.checkVisibility === "function" ? button.checkVisibility() : true));
}

/**
 * Focus after a line was removed with the keyboard or from its detail: the
 * next line's check, else the one before; when that check is disabled (the
 * checks could not be read), the line's "Ta bort"; else "Lägg till vara".
 */
function useFocusAfterRemoval(
  rootRef: RefObject<HTMLDivElement | null>,
  focusAfterRef: RefObject<string | null>,
  order: readonly string[],
) {
  const lastOrder = useRef<readonly string[]>(order);
  useEffect(() => {
    const removed = focusAfterRef.current;
    if (removed !== null && !order.includes(removed)) {
      const before = lastOrder.current;
      const index = before.indexOf(removed);
      const neighbours = index === -1 ? [] : [...before.slice(index + 1), ...before.slice(0, index).reverse()];
      const target = neighbours.find((key) => order.includes(key));
      const row = target
        ? [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-line-key]") ?? [])].find(
            (element) => element.dataset.lineKey === target,
          )
        : undefined;
      // The row's check; when checking is off, the row's "Ta bort" (its last button); else "Lägg till vara".
      const element =
        row?.querySelector<HTMLElement>("[role=checkbox]:not([disabled])") ??
        [...(row?.querySelectorAll<HTMLElement>("button:not([role=checkbox]):not([disabled])") ?? [])].at(-1) ??
        visibleAddButton();
      element?.focus();
      focusAfterRef.current = null;
    }
    lastOrder.current = order;
  });
}

export function ShoppingList({
  plan,
  lines: savedLines,
  hiddenLines = noLines,
  pantryUnavailable,
  staplesSkipped = 0,
  checksUnavailable = false,
  pendingClear = 0,
  searchIngredients = noSuggestions,
  matchNames,
  store = null,
  storeUnavailable = false,
  productChoices = noChoices,
  productChoicesUnavailable = false,
  unreadableChoices = noUnreadable,
  offerTags: offerTagsLater,
  site = null,
  isQuietSwitch,
  onBusyChange,
  onOfflineChange,
  userId = null,
  empty,
  openAddOnStart = false,
  filter: initialFilter = null,
  marks = noMarks,
  addedAt = noAddedAt,
  now = null,
}: ShoppingListProps) {
  const planId = plan?.id ?? null;
  // The offers are read after the list is shown: until they are in, no line has a tag.
  const [offerTags, setOfferTags] = useState<Readonly<Record<string, OfferTagData>> | null>(null);
  const { checks, toggle, notice, offline, saving, settling } = useChecks(userId, planId, savedLines, handleSettled);
  const removal = useLineRemoval(planId, savedLines);
  // Inköpslistan asks before the first removal (the bin, the swipe and "Ta bort" in the detail),
  // then removes at once for 60 s after every removal. "Ångra" stays. The window is the list's own
  // ("shopping-list"): a removal on Matvaror or the meal plan never opens it.
  const { requestDelete, dialog: deleteDialog } = useConfirmDelete({ graceKey: "shopping-list" });
  // "Ta bort viktiga" / "Ta bort övriga" at the end of the list: always asks (it is many at once), and "Ångra" takes them all back.
  const { requestDelete: requestBulkDelete, dialog: bulkDialog } = useConfirmDelete();
  const removeAfterAsking = (line: ShoppingLine, moveFocus: boolean) =>
    requestDelete({
      question: `Ta bort ${line.label} från inköpslistan?`,
      onConfirm: () => removal.remove(line, moveFocus),
    });
  /** "Viktig" toggled here and not yet read back from the server: by line key. */
  const [flagChanges, setFlagChanges] = useState<Readonly<Record<string, boolean>>>({});
  const { showToast } = useToast();
  const toggleFlag = (line: ShoppingLine) => {
    const next = line.flagged !== true;
    setFlagChanges((current) => ({ ...current, [line.key]: next }));
    const undo = () => setFlagChanges((current) => ({ ...current, [line.key]: !next }));
    setFlagged({ key: line.key, flagged: next }).then(
      (result) => {
        if (result.ok) return;
        undo();
        showToast(result.error.message, { role: "alert" });
      },
      () => {
        undo();
        showToast(errorMessages.shopping_flag_failed, { role: "alert" });
      },
    );
  };
  const lines = useMemo(
    () =>
      removal.shown.map((line) => {
        const checked = checks[checkId(planId, line.key)] ?? line.checked;
        // "Viktig": a flag just toggled shows at once; a line in the basket is bought, so it carries no flag.
        const flagged = !checked && (flagChanges[line.key] ?? line.flagged === true);
        if (checked === line.checked && flagged === (line.flagged === true)) return line;
        const unflagged = { ...line, checked };
        delete unflagged.flagged;
        return flagged ? { ...unflagged, flagged: true as const } : unflagged;
      }),
    [planId, removal.shown, checks, flagChanges],
  );
  // "Finns redan" in the review of a list that was photographed or pasted.
  const existingLines = useMemo(() => existingLinesOf(lines), [lines]);
  const own = useOwnChanges(savedLines);
  const router = useRouter();
  const pantry = usePutInPantry(planId, site?.id ?? null, savedLines, own);
  // The lines "Lägg till i Matvaror" acts on, as shown (a tap shows before it is saved); a checked text line is not one.
  const toPantry = lines.flatMap((line) => (canPutInPantry(line) ? [line.key] : []));
  // The sets are new each render; one set per content, so the announcement's effect runs only on a change.
  const touchedIds = [...new Set([...removal.touched, ...own.touched])].sort().join("\n");
  const touched = useMemo(() => new Set(touchedIds ? touchedIds.split("\n") : []), [touchedIds]);
  const announcement = useRecountAnnouncement(lines, planId, touched, site, isQuietSwitch);
  // "Lägg till i Matvaror", or a check on its way: the page lets "Byt" wait, so the list is not switched under it.
  const busy = pantry.pending || saving;
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  useEffect(() => {
    onOfflineChange?.(offline);
  }, [offline, onOfflineChange]);
  const hasDishes = plan !== null && plan.dishCount > 0;
  const hasLines = lines.length > 0;
  const siteName = shownSiteName(site);
  /** Egna or Till rätter (no chip chosen: every line); kept in the address so a reload keeps it. */
  const [filter, setFilter] = useState<ListFilter | null>(initialFilter);
  const changeFilter = (next: ListFilter | null) => {
    setFilter(next);
    const params = new URLSearchParams(window.location.search);
    if (next) params.set("visa", listFilterParam[next]);
    else params.delete("visa");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  };
  const shownLines = useMemo(() => lines.filter((line) => matchesListFilter(line, filter)), [lines, filter]);
  // The lines left, per category; the checked ones are in I korgen, in the same category order.
  const groups = useMemo(() => groupByCategory(shownLines.filter((line) => !line.checked)), [shownLines]);
  const flaggedLeft = shownLines.filter((line) => !line.checked && line.flagged === true);
  const unflaggedLeft = shownLines.filter((line) => !line.checked && line.flagged !== true);
  const removeMany = (which: "flagged" | "unflagged") => {
    const chosen = which === "flagged" ? flaggedLeft : unflaggedLeft;
    requestBulkDelete({
      question: which === "flagged" ? `Ta bort ${chosen.length} ${chosen.length === 1 ? "viktig vara" : "viktiga varor"}?` : `Ta bort ${chosen.length} ${chosen.length === 1 ? "vara" : "varor"} utan stjärna?`,
      detail: which === "flagged" ? "De stjärnmarkerade varorna som inte är i korgen tas bort. Du kan ångra direkt efteråt." : "Allt som inte är stjärnmarkerat och inte i korgen tas bort. Du kan ångra direkt efteråt.",
      undoable: true,
      onConfirm: () => chosen.forEach((line) => removal.remove(line, false)),
    });
  };
  const leftKeys = groups.flatMap(({ lines: categoryLines }) => categoryLines.map((line) => line.key));
  const inBasket = useMemo(
    () => groupByCategory(shownLines.filter((line) => line.checked)).flatMap(({ lines: categoryLines }) => categoryLines),
    [shownLines],
  );
  const basketKeys = inBasket.map((line) => line.key);
  /** I korgen unfolded (Story 3.9): open from the start; the choice is kept per device. */
  const [basketOpen, setBasketOpen] = useState(true);
  useEffect(() => {
    // Read after hydration, so the server and the first render agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (readBasketOpen() === false) setBasketOpen(false);
  }, []);
  const changeBasketOpen = (open: boolean) => {
    setBasketOpen(open);
    writeBasketOpen(open);
  };
  /** A line whose check could not be taken back: I korgen opens once it is there again. */
  const [reopenFor, setReopenFor] = useState<string | null>(null);
  if (reopenFor !== null && inBasket.some((line) => line.key === reopenFor)) {
    setReopenFor(null);
    setBasketOpen(true);
  }
  const basketShown = basketOpen && inBasket.length > 0;
  const rootRef = useRef<HTMLDivElement>(null);
  useFocusAfterRemoval(rootRef, removal.focusAfterRef, [...leftKeys, ...(basketShown ? basketKeys : [])]);
  const { announcement: moveAnnouncement, announce } = useMoveAnnouncement();
  /**
   * Focus to move once the line has moved (the basket row's "Visa" after the
   * first check, a line back in its category, a line that went back): tried
   * once, in the first commit that shows `key` as `checked`, and dropped when
   * Pontus presses or focuses anything else first.
   */
  const pendingFocus = useRef<{ target: FocusTarget; area: FocusArea; key: string; checked: boolean; viaPointer: boolean } | null>(
    null,
  );
  useEffect(() => {
    const pending = pendingFocus.current;
    if (pending === null) return;
    const line = lines.find((item) => item.key === pending.key);
    if (line && line.checked !== pending.checked) return;
    pendingFocus.current = null;
    const element = focusElement(rootRef.current, pending.target, pending.area);
    if (element) moveFocus(element, pending.viaPointer);
  });
  /**
   * How and when the last press began ("touch", "mouse", "pen" or
   * "keyboard", at the event's timeStamp; `repeat` for a held key), the last
   * click (its timeStamp and click count), and the click that last moved a
   * line, for the double tap guard.
   */
  const lastPress = useRef<{ type: string; at: number; repeat: boolean } | null>(null);
  const lastClick = useRef<{ at: number; detail: number } | null>(null);
  const lastMove = useRef<{ key: string; at: number } | null>(null);
  /** A tap the double tap guard ignored, for a short cue on its check; a new id each time. */
  const [ignored, setIgnored] = useState<{ key: string; id: number } | null>(null);
  useEffect(() => {
    if (!ignored) return;
    const timer = setTimeout(() => setIgnored((before) => (before?.id === ignored.id ? null : before)), ignoredCueMs);
    return () => clearTimeout(timer);
  }, [ignored]);
  /**
   * A check from the list (`checked`) or from I korgen (not `checked`). The
   * press and click are read once. The second click of a double tap or
   * double click, on another line within doubleTapGuardMs of the last move,
   * is ignored with a short cue; an activation without a fresh pointer press
   * (VoiceOver, Voice Control, Switch Control, a key) always counts. Then
   * focus moves, to the next line's check in the same place, else the one
   * before, else the basket row's "Visa" (from the list) or the line itself
   * back in its category (from I korgen); the line moves, and the move is
   * announced.
   */
  const moveLine = (line: ShoppingLine, checked: boolean) => {
    const press = lastPress.current;
    const click = lastClick.current;
    lastPress.current = null;
    lastClick.current = null;
    const clickAt = click?.at ?? null;
    const viaPointer =
      press !== null && press.type !== "keyboard" && clickAt !== null && clickAt >= press.at && clickAt - press.at < pressFreshMs;
    const guarded = clickAt !== null && (viaPointer || (click?.detail ?? 0) > 1);
    const previous = lastMove.current;
    if (guarded && previous && previous.key !== line.key && clickAt - previous.at < doubleTapGuardMs) {
      setIgnored((before) => ({ key: line.key, id: (before?.id ?? 0) + 1 }));
      return;
    }
    lastMove.current = guarded ? { key: line.key, at: clickAt } : null;
    const order = checked ? leftKeys : basketKeys;
    const area: FocusArea = checked ? "list" : "basket";
    const index = order.indexOf(line.key);
    const neighbour = index === -1 ? undefined : (order[index + 1] ?? order[index - 1]);
    const target: FocusTarget = neighbour ? { kind: "check", key: neighbour } : checked ? { kind: "basket-toggle" } : { kind: "check", key: line.key };
    const targetArea: FocusArea = neighbour ? area : "list";
    // Before the line leaves, so focus never falls back to the page.
    const element = target.kind === "check" && target.key === line.key ? null : focusElement(rootRef.current, target, targetArea);
    if (element) {
      pendingFocus.current = null;
      moveFocus(element, viaPointer);
    } else {
      pendingFocus.current = { target, area: targetArea, key: line.key, checked, viaPointer };
    }
    toggle(line.key, checked);
    // No toast: the line moving to I korgen and its check are the feedback, and a tap there takes it back.
    announce(checked ? inBasketAnnouncement(lineName(line)) : backOnListAnnouncement(lineName(line)));
  };
  /** The saved checks of the latest taps, by line, to compare with the list once every save has settled. */
  const savedChecks = useRef(new Map<string, boolean>());
  /**
   * A line that went back where it was: its check was not saved, or the
   * server's list disagrees once the save has settled. The move's text is
   * replaced by where the line is now, focus goes to its check, and I korgen
   * opens when the line lands there.
   */
  function lineWentBack(key: string, intended: boolean) {
    const line = lines.find((item) => item.key === key) ?? savedLines.find((item) => item.key === key);
    if (!line) return;
    const back = !intended;
    if (back) setReopenFor(key);
    pendingFocus.current = { target: { kind: "check", key }, area: back ? "basket" : "list", key, checked: back, viaPointer: true };
    announce(back ? inBasketAnnouncement(lineName(line)) : backOnListAnnouncement(lineName(line)));
  }
  function handleSettled(key: string, checked: boolean, saved: boolean) {
    if (saved) savedChecks.current.set(key, checked);
    else {
      savedChecks.current.delete(key);
      lineWentBack(key, checked);
    }
  }
  // Once nothing is being saved, the list shows the server's checks: one that differs from its save went back.
  useEffect(() => {
    if (settling || savedChecks.current.size === 0) return;
    const expected = [...savedChecks.current];
    savedChecks.current.clear();
    for (const [key, checked] of expected) {
      const shown = lines.find((item) => item.key === key);
      if (shown && shown.checked !== checked) lineWentBack(key, checked);
    }
  });
  const { sheet, closeSheet } = useAddItemSheet(openAddOnStart);
  /** Listpostdetalj: the line as it was when its name was tapped, on the plan it was shown for. */
  const [detail, setDetail] = useState<{ open: boolean; session: number; line: ShoppingLine; planId: string | null } | null>(null);
  const openDetail = (line: ShoppingLine) => {
    // Without a plan only an own item has a detail.
    if (planId === null && !line.isCustom) return;
    setDetail((current) => ({ open: true, session: (current?.session ?? 0) + 1, line, planId }));
  };
  // The line is gone from the list while its detail is open (counted again elsewhere): the detail closes.
  if (detail?.open && !lines.some((line) => line.key === detail.line.key)) {
    setDetail({ ...detail, open: false });
  }
  // "Kopiera till ICA-varukorgen": the export is built from the lines as shown, a check not yet saved included.
  const basket = useSendBasket({
    lines,
    store,
    storeUnavailable,
    productChoices,
    productChoicesUnavailable,
    unreadableChoices,
    checksUnavailable,
    planName: plan?.name ?? null,
  });
  const canSend = exportableLines(lines).length > 0;
  const [hiddenSheet, setHiddenSheet] = useState(false);
  // The bin on a row asks once, then removes at once for 60 s and offers "Ångra" (see `useConfirmDelete` above).
  // Nothing hidden any more: the sheet closes.
  if (hiddenSheet && hiddenLines.length === 0) setHiddenSheet(false);
  /** A line's row, the same among the lines left and in I korgen. */
  const lineRow = (line: ShoppingLine) => (
    <ShoppingLineRow
      key={line.key}
      line={line}
      meta={lineMetaText(line, plan?.dishTitles ?? {}, siteName, !pantryUnavailable)}
      offerTag={line.ingredientId ? (offerTags?.[line.ingredientId] ?? null) : null}
      onCheckedChange={(checked) => moveLine(line, checked)}
      onRemove={(moveFocus) => removeAfterAsking(line, moveFocus)}
      onToggleFlag={() => toggleFlag(line)}
      onOpen={() => openDetail(line)}
      checkingOff={checksUnavailable}
      ignoredTap={ignored?.key === line.key ? ignored.id : null}
      mark={shownMark(line, marks)}
      // UX-01: "Ny" only on what someone else added; never on a line from my own planning or my own items.
      isNew={now !== null && !line.checked && shownMark(line, marks)?.kind === "added" && isNewLine(line, addedAt, now)}
    />
  );

  return (
    <div
      ref={rootRef}
      // How a press began, for the double tap guard: a finger's taps only.
      // How a press began, for the double tap guard; any press of Pontus's own drops a focus still waiting.
      onPointerDownCapture={(event) => {
        lastPress.current = { type: event.pointerType, at: event.timeStamp, repeat: false };
        pendingFocus.current = null;
      }}
      onKeyDownCapture={(event) => {
        lastPress.current = { type: "keyboard", at: event.timeStamp, repeat: event.repeat };
        pendingFocus.current = null;
        // A held Enter repeats its click: on a check it would empty the list one line at a time.
        if (event.repeat && (event.key === "Enter" || event.key === " ") && (event.target as HTMLElement).getAttribute("role") === "checkbox") {
          event.preventDefault();
        }
      }}
      onClickCapture={(event) => {
        lastClick.current = { at: event.timeStamp, detail: event.detail };
      }}
      className="flex flex-col gap-6"
    >
      {offerTagsLater ? (
        <Suspense fallback={null}>
          <OfferTagsLoader promise={offerTagsLater} onLoaded={setOfferTags} />
        </Suspense>
      ) : null}
      {/* Mounted empty, so a recount is announced when its text arrives. */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only" data-testid="list-announcement">
        {announcement.text ? <span key={announcement.count}>{announcement.text}</span> : null}
      </div>
      {/* "Citron i korgen.": what a check just did, apart from the recount's text. */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only" data-testid="check-announcement">
        {moveAnnouncement.text ? <span key={moveAnnouncement.count}>{moveAnnouncement.text}</span> : null}
      </div>
      {plan && plan.skippedCount > 0 ? (
        // Close under the week control, as part of the header (the week and its dish count are in the control).
        <div className="-mt-4 flex flex-col gap-1">
          <p data-testid="list-skipped" className="text-meta text-ink-2">
            {skippedDishesText(plan.skippedCount)}
          </p>
        </div>
      ) : null}
      {/* Nothing is taken off, but the list is still there: a status, not an alert. */}
      {hasDishes && pantryUnavailable ? <Notice role="status">{pantryUnreadText}</Notice> : null}
      {(hasDishes || hasLines) && checksUnavailable ? <Notice role="status">{checksUnreadText}</Notice> : null}
      {/* Story 17.8: no connection, or checks waiting to be sent; calm, nothing is lost. */}
      {offline ? <Notice role="status">{offlineChecksText}</Notice> : null}
      {/* A check that was not saved, or a plan switched elsewhere; a new element per failure, so it is announced again. */}
      {notice ? (
        <Notice key={notice.id} role="alert">
          {notice.text}
        </Notice>
      ) : null}
      {/* Story 16.18: "Ändra" on the confirmation; at the top level, since the list may be empty by then. */}
      {pantry.unpacking ? (
        <UnpackSheet
          key={pantry.unpacking.run}
          open={pantry.unpacking.open}
          items={pantry.unpacking.items}
          siteId={pantry.unpacking.siteId}
          onClose={pantry.closeUnpacking}
          onSiteGone={() => router.refresh()}
        />
      ) : null}
      {/* "Lägg till i Matvaror" that failed; trying again adds nothing twice. */}
      {pantry.notice ? (
        <Notice key={`pantry-${pantry.notice.id}`} role="alert">
          {pantry.notice.text}
        </Notice>
      ) : null}
      {/* "Kopiera till ICA-varukorgen" without a store that can be read: nothing was copied. */}
      {basket.storeNotice !== null ? (
        <Notice
          key={`store-${basket.storeNotice}`}
          role="alert"
          action={
            <Link href="/installningar/butiker" className={buttonClasses("text")}>
              {openSettingsText}
            </Link>
          }
        >
          {errorMessages.shopping_export_store_missing}
        </Notice>
      ) : null}
      <CustomItemSheet
        open={sheet.open}
        session={sheet.session}
        searchIngredients={searchIngredients}
        listImport={{ matchNames, existing: existingLines }}
        onClose={closeSheet}
      />
      {plan === null && !hasLines ? (
        <EmptyState action={empty?.action}>{empty?.text ?? emptyPlanText}</EmptyState>
      ) : (
        <>
          {!hasLines ? (
            // "Allt till veckans rätter finns redan hemma." (or "… i Matvaror för Stugan.") only when the list has no lines at all, own items included.
            hasDishes ? (
              <EmptyState>{allInStockText(siteName)}</EmptyState>
            ) : (
              <EmptyState action={empty?.action}>{empty?.text ?? emptyPlanText}</EmptyState>
            )
          ) : (
            <div data-list-lines className="flex flex-col gap-4">
              {/* The progress is the whole list's, whatever the filter shows. */}
              <ProgressRow left={itemsLeft(lines)} checked={lines.filter((line) => line.checked).length} total={lines.length} />
              <ListFilterChips filter={filter} onChange={changeFilter} lines={lines} />
              {filter !== null && groups.length === 0 ? (
                <EmptyState className="py-8">{filterEmptyText(filter, inBasket.length > 0)}</EmptyState>
              ) : null}
              {groups.map(({ category, lines: categoryLines }) => (
                <CategorySection key={category} category={category}>
                  {categoryLines.map(lineRow)}
                </CategorySection>
              ))}
            </div>
          )}
          {inBasket.length > 0 ? (
            <Basket open={basketShown} onOpenChange={changeBasketOpen} count={inBasket.length}>
              {inBasket.map(lineRow)}
            </Basket>
          ) : null}
          {hiddenLines.length > 0 ? (
            <Button variant="text" fullWidth aria-haspopup="dialog" onClick={() => setHiddenSheet(true)}>
              {hiddenLinesButtonText(hiddenLines.length)}
            </Button>
          ) : null}
          {plan ? (
            <HiddenLinesSheet
              open={hiddenSheet}
              planId={plan.id}
              lines={hiddenLines}
              onShow={own.track}
              vagueText={missingText(siteName, !pantryUnavailable)}
              onClose={() => setHiddenSheet(false)}
            />
          ) : null}
          {canSend ? (
            // UX-02: both at the end of the list, as text buttons: nothing about sending is pinned any more.
            <div className="flex flex-col items-center">
              <Button variant="text" disabled={saving} onClick={basket.send}>
                {sendButtonText(store)}
              </Button>
              <Button variant="text" onClick={basket.share}>
                {shareButtonText}
              </Button>
              {/* Story 19.2: "Så funkar det" lives in Hjälp och tips, under Inköpslista. */}
            </div>
          ) : null}
          {flaggedLeft.length > 0 ? (
            // The two big clean-ups, short, at the very end: what is starred, or everything that is not (never what is in the basket).
            <div className="flex flex-col items-center" data-testid="bulk-remove">
              <Button variant="text" onClick={() => removeMany("flagged")} data-testid="remove-flagged">
                {`Ta bort viktiga (${flaggedLeft.length})`}
              </Button>
              {unflaggedLeft.length > 0 ? (
                <Button variant="text" onClick={() => removeMany("unflagged")} data-testid="remove-unflagged">
                  {`Ta bort övriga (${unflaggedLeft.length})`}
                </Button>
              ) : null}
            </div>
          ) : null}
          {staplesSkipped > 0 ? (
            // Basvaror (Pontus 2026-11-02): left out silently, said once, small, at the end.
            <p data-testid="staples-footer" className="text-center text-meta text-ink-3">
              {staplesFooterText} ·{" "}
              <Link
                href="/installningar/basvaror"
                className="inline-flex min-h-tap items-center text-accent underline-offset-2 hover:underline"
              >
                Ändra
              </Link>
            </p>
          ) : null}
          {/* UX-02: the one pinned button, only while a line is checked off (as shown, before the check is saved), and while the flow runs.
              Also for checks an interrupted run left behind (pendingClear), so the retry stays reachable.
              Not in a week without a plan: the pantry flow is for the current plan's list. */}
          {plan !== null && !checksUnavailable && (toPantry.length > 0 || pendingClear > 0 || pantry.pending) ? (
            <FixedAction glass>
              <PutInPantryButton
                disabled={pantry.pending || saving}
                busy={pantry.pending}
                count={toPantry.length}
                onPut={() => void pantry.put(toPantry)}
              />
            </FixedAction>
          ) : null}
          <StepsSheet open={basket.stepsOpen} store={store} onClose={basket.closeSteps} />
          {/* Mounted from the first refused copy, and kept, so it can close with its animation. */}
          {basket.sheet ? (
            <ExportSheet state={basket.sheet} onCopy={basket.copyAgain} onClose={basket.closeSheet} />
          ) : null}
          {deleteDialog}
          {bulkDialog}
          {/* Mounted from the first tap on a name, and kept, so it can close with its animation. */}
          {detail ? (
            <LineDetailSheet
              open={detail.open && detail.planId === planId}
              session={detail.session}
              planId={detail.planId}
              line={detail.line}
              flagged={lines.find((line) => line.key === detail.line.key)?.flagged === true}
              onToggleFlag={() => toggleFlag(lines.find((line) => line.key === detail.line.key) ?? detail.line)}
              byLine={lineDetailByText(shownMark(lines.find((line) => line.key === detail.line.key) ?? detail.line, marks), addedAt[detail.line.key])}
              dishTitles={plan?.dishTitles ?? {}}
              searchIngredients={searchIngredients}
              onRemove={removeAfterAsking}
              onChange={own.track}
              onClose={() => setDetail((current) => (current ? { ...current, open: false } : current))}
            />
          ) : null}
        </>
      )}
    </div>
  );
}

/**
 * Framstegsrad (DESIGN.md, progress-row; FR-43): "8 varor kvar" and "6 av 14 i korgen" ("Allt ligger i korgen"
 * when everything is checked off), counted over the lines not hidden. Not shown for now (UX 2026-11-18: the top of the
 * list was too noisy), but kept in the page for screen readers, which read the same two texts as before.
 */
function ProgressRow({ left, checked, total }: { left: number; checked: number; total: number }) {
  const text = progressText(left, checked, total);
  return (
    <p data-testid="list-progress" className="sr-only">
      {text.left}
      {text.basket ? ` ${text.basket}` : null}
    </p>
  );
}

/**
 * A display category's lines: the heading with its tile and count, and the
 * lines in a list group named by it. A plain div, so a category is no
 * landmark of its own (components/README.md).
 */
function CategorySection({ category, children }: { category: Category; children: ReactNode[] }) {
  const headingId = useId();
  return (
    <div data-testid="list-category" className="flex flex-col gap-2">
      <CategoryHeader id={headingId} category={category} count={children.length} showCount={false} />
      <ListGroup labelledBy={headingId} inset={56} className="@container">
        {children}
      </ListGroup>
    </div>
  );
}

/**
 * The filter chips above the categories (Story 19.3's Chip and ChipRow, as in Recept): Egna and
 * Till rätter, each with the number of its lines left to buy. No chip chosen is Alla; pressing
 * the chosen chip lets it go.
 */
function ListFilterChips({
  filter,
  onChange,
  lines,
}: {
  filter: ListFilter | null;
  onChange: (filter: ListFilter | null) => void;
  lines: readonly ShoppingLine[];
}) {
  return (
    <ChipRow role="group" aria-label="Visa" data-testid="list-filters">
      {LIST_FILTERS.map((entry) => {
        const selected = filter === entry;
        const count = lines.filter((line) => !line.checked && matchesListFilter(line, entry)).length;
        return (
          <Chip
            key={entry}
            className="snap-start"
            selected={selected}
            aria-pressed={selected}
            aria-label={`${listFilterLabels[entry]} ${count}`}
            count={count}
            onClick={() => onChange(selected ? null : entry)}
          >
            {listFilterLabels[entry]}
          </Chip>
        );
      })}
    </ChipRow>
  );
}

/**
 * I korgen (DESIGN.md, basket-row; FR-43): the basket row "6 varor i korgen",
 * a heading so that heading navigation finds the basket also when it is
 * folded, with the text button "Visa" ("Visa I korgen (6 varor)" for screen
 * readers), which unfolds the heading "I korgen" and the checked lines under
 * it, struck through, and becomes "Dölj".
 */
function Basket({
  open,
  onOpenChange,
  count,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  /** The checked lines' rows, shown when unfolded. */
  children: ReactNode;
}) {
  const headingId = useId();
  const regionId = useId();
  return (
    <>
      <div data-testid="basket-row" className="flex items-center justify-between gap-3 pl-1">
        <h2 id={headingId} className="min-w-0 text-body text-ink-2">
          {basketText(count)}
        </h2>
        <Button
          variant="text"
          data-basket-toggle
          aria-label={basketToggleText(open, count)}
          aria-expanded={open}
          // Only while the region is there, so it never points at nothing.
          aria-controls={open ? regionId : undefined}
          onClick={() => onOpenChange(!open)}
          // In px like the page's gutter, so a larger root font never pushes it past the edge.
          className="-mr-[12px] shrink-0"
        >
          {open ? "Dölj" : "Visa"}
        </Button>
      </div>
      {open ? (
        <div id={regionId} data-testid="basket">
          <ListGroup labelledBy={headingId} inset={56} className="@container">{children}</ListGroup>
        </div>
      ) : null}
    </>
  );
}

/**
 * One listpost (DESIGN.md, list-row; FR-43): the square check (Checkbox,
 * 22 px in a 44 × 44 px tap area) to the left, the name with the amount after
 * it in ink-2 ("Gul lök 2 st"), the line under it, and the offer tag after the name. Checked (in I korgen), the name is struck through in ink-3. The
 * check and the text are separate tap targets: with `onOpen`, the text is a
 * button that opens Listpostdetalj. With `onRemove`, swiping the row to the
 * left reveals "Ta bort" (SwipeRow), also reached with Tab after the row.
 */
const basketOpenKey = "matkoll:basket-open";
function readBasketOpen(): boolean | null {
  try {
    const value = window.localStorage.getItem(basketOpenKey);
    return value === null ? null : value === "1";
  } catch {
    return null;
  }
}
function writeBasketOpen(open: boolean) {
  try {
    window.localStorage.setItem(basketOpenKey, open ? "1" : "0");
  } catch {
    // Not kept: I korgen is open again next time.
  }
}

export function ShoppingLineRow({
  line,
  meta,
  offerTag = null,
  onCheckedChange,
  onRemove,
  onToggleFlag,
  onOpen,
  checkingOff = false,
  ignoredTap = null,
  mark = null,
  isNew = false,
}: {
  line: ShoppingLine;
  /** The line under the name (lineMetaText), or `null`. */
  meta: string | null;
  /** The line's offer in the selected store this week (UX-20), or `null`. */
  offerTag?: OfferTagData | null;
  onCheckedChange: (checked: boolean) => void;
  /** Removes or hides the line; `moveFocus` when it came from the keyboard. */
  onRemove?: (moveFocus: boolean) => void;
  /** The star on the right: marks the line "Viktig" or takes the mark off. Removing is a swipe (`onRemove`). */
  onToggleFlag?: () => void;
  /** Opens the line's Listpostdetalj. */
  onOpen?: () => void;
  /** Checking is off: the saved checks could not be read. */
  checkingOff?: boolean;
  /** A tap on the check was ignored (doubleTapGuardMs): a new number each time, for a short cue; `null` for none. */
  ignoredTap?: number | null;
  /** Story 21.3: someone else checked the line off or added it (shownMark); their initial goes before the amount. */
  mark?: ReturnType<typeof shownMark>;
  /** Added within the last 48 hours and not ticked (line-news.ts): the small mint "Ny" after the name. */
  isNew?: boolean;
}) {
  const metaId = useId();
  const amount = lineAmountText(line);
  const offer = line.isCustom ? splitOfferNote(line.label) : null;
  const shownName = offer ? offer.name : line.label;
  // In a very narrow list (200 % text on a small phone) the amount would squeeze the name to a letter per line:
  // there it follows the name instead, drawn by CSS from `data-amount` (never in the text, so nothing is read twice).
  const title = (
    <span data-amount={amount || undefined} className="@max-[20rem]:after:ml-1.5 @max-[20rem]:after:font-normal @max-[20rem]:after:text-ink-2 @max-[20rem]:after:content-[attr(data-amount)]">
      {/* The name in its own element, so it is still found by its exact text beside "Ny". */}
      {isNew ? <span>{shownName}</span> : shownName}
      {/* UX-20: an item from an offer shows the price as an OfferTag after the name, read together with it. */}
      {offer ? <OfferTag tag={{ name: offer.name, price: offer.price }} priceOnly className="ml-1.5" /> : offerTag ? <OfferTag tag={offerTag} priceOnly className="ml-1.5" /> : null}
      {/* "Ny" (Pontus 2026-11-04): the "Egen" label's shape in mint; said in srStatus, so hidden here. */}
      {isNew ? (
        <span aria-hidden="true" data-testid="line-new" className="ml-1.5 inline-block rounded-xs bg-mint px-1.5 py-px align-middle text-badge text-mint-ink">
          Ny
        </span>
      ) : null}
    </span>
  );
  const shared = {
    as: "div" as const,
    title,
    // An id, so the check is described by it ("Saknas i Stugan · Korv stroganoff").
    // Story 19.7: an own item has the small label "Egen"; a recipe line says "Till <rätt>" on one line.
    meta: meta ? (
      <span id={metaId}>
        {line.isCustom ? <span className="inline-block rounded-xs bg-sky px-1.5 py-px align-middle text-badge text-sky-ink">{meta}</span> : meta}
      </span>
    ) : null,
    plain: true,
    oneLine: true,
    crossedOut: line.checked,
    // The strike-through, said: "Grädde 3 dl, i korgen"; and who else did it: "…, i korgen, bockad av Martina".
    srStatus: [line.checked ? "i korgen" : null, line.flagged ? "viktig" : null, isNew ? "ny" : null, mark ? markLabel(mark) : null].filter(Boolean).join(", ") || undefined,
    leading: (
      <CheckCircle
        checked={line.checked}
        onCheckedChange={onCheckedChange}
        label={checkLabel(line)}
        disabled={checkingOff}
        describedBy={meta ? metaId : undefined}
        // The ignored tap's cue: a ring that fades, without motion when "Minska rörelse" is on.
        className={
          ignoredTap === null || ignoredTap === undefined
            ? undefined
            : "motion-safe:animate-ignored-tap motion-reduce:outline-2 motion-reduce:-outline-offset-2 motion-reduce:outline-accent"
        }
      />
    ),
    trailing:
      amount || (onToggleFlag && !line.checked) || mark ? (
        <>
          {/* Story 21.3 (decision 6): someone else's initial, 20 px in their shade; said in srStatus. */}
          {mark ? (
            <Avatar initial={initialOf(mark.mark.name)} size={20} tone={mark.mark.tone} className="mr-1.5" data-testid="line-mark" title={markLabel(mark)} />
          ) : null}
          {/* Story 19.7: the amount to the right in grey, struck through with the name when checked. */}
          {amount ? <span data-testid="line-amount" className={cx("pr-1 text-right text-[0.9375rem] leading-5 whitespace-nowrap @max-[20rem]:hidden", line.checked ? "text-ink-3 line-through" : "text-ink-2")}>{amount}</span> : null}
          {onToggleFlag && !line.checked ? (
            <button
              type="button"
              aria-pressed={line.flagged === true}
              aria-label={`${flagLabel} ${line.label}`}
              data-testid="line-star"
              onClick={onToggleFlag}
              className="flex size-tap shrink-0 items-center justify-center rounded-md focus-visible:-outline-offset-2 hover:bg-hairline active:bg-hairline"
            >
              <StarIcon size={22} className={line.flagged ? undefined : "opacity-30 grayscale"} />
            </button>
          ) : null}
        </>
      ) : undefined,
  };
  const row = onOpen ? (
    <ListRow
      {...shared}
      onPress={onOpen}
      pressProps={{ "data-testid": "shopping-line-name", "aria-haspopup": "dialog" }}
    />
  ) : (
    <ListRow {...shared} />
  );
  return (
    <li data-testid="shopping-line" data-line-key={line.key} data-checked={line.checked}>
      {onRemove ? (
        <SwipeRow actionLabel="Ta bort" actionName={`Svep bort ${line.label}`} onAction={(via) => onRemove(via === "keyboard")}>
          {row}
        </SwipeRow>
      ) : (
        row
      )}
    </li>
  );
}
