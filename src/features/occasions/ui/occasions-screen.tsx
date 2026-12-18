"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/button";
import { CategoryHeader } from "@/components/category-header";
import { CheckCircle } from "@/components/check-circle";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { CATEGORIES, type Section } from "@/features/catalog";
import { Chip, ChipRow } from "@/components/chip";
import { FieldLabel, Input } from "@/components/field";
import { CheckIcon, LockIcon, LockOpenIcon, MinusIcon, PlusIcon, TrashIcon, UsersIcon } from "@/components/icons";
import { Notice } from "@/components/notice";
import { RecipeImage } from "@/components/recipe-image";
import { Sheet } from "@/components/sheet";
import { SwipeRow } from "@/components/swipe-row";
import { errorMessages, type Result } from "@/lib/errors";
import { useOption } from "@/lib/use-option";
import { deleteOccasion, loadOccasions, saveOccasionChange } from "../actions/occasions";
import { diffOccasion, type OccasionChange } from "../domain/occasion-change";
import {
  type Course,
  changeDish,
  clampGuests,
  copyOccasion,
  courses,
  dateText,
  daysUntil,
  fitsFeast,
  feastsOf,
  isDate,
  isEditable,
  kindOf,
  type ListRecipe,
  maxOccasions,
  newOccasion,
  type Occasion,
  type OccasionDish,
  occasionKinds,
  type OccasionType,
  perGuestChoices,
  courseWarning,
  kcalPerGuest,
  suggestionScore,
  dishAdvice,
  portionsText,
  prepDayChoices,
  prepDaysText,
  prepPlan,
  occasionsStorageKey,
  readOccasions,
  isUuid,
  newId,
  shoppingList,
  statusLabels,
  suggestedDate,
  toggleChecked,
  removedKeys,
  restoreLines,
  withOwnItem,
  withoutLine,
  withoutTicked,
  hasTicks,
  withoutTicks,
  todayText,
  untilText,
  withDish,
  withoutDish,
  dishesOf,
} from "../domain/occasions";

// Högtider: the list of the feasts planned, and one feast opened with its three views: Rätter (the parts of the table
// with the recipes on them and the guests), Inköpslista (its own list, with ticks) and Lagningslista (what to make when).
// Kept on this device. The recipes are the household's own, put together by the page.

type View = "dishes" | "list" | "cook";
const viewLabels: Record<View, string> = { dishes: "Rätter", list: "Inköpslista", cook: "Lagningslista" };

const cardClasses = "flex flex-col gap-2 rounded-lg bg-surface p-4";

/** How the screen reaches the household's occasions: the server actions, or stand-ins in a test. */
export type OccasionsApi = {
  load: () => Promise<Result<Occasion[]>>;
  save: (change: OccasionChange) => Promise<Result<null>>;
  remove: (id: string) => Promise<Result<null>>;
};
const serverApi: OccasionsApi = { load: loadOccasions, save: saveOccasionChange, remove: deleteOccasion };

/** How often another member's changes are fetched while the page is open. */
const refreshMs = 10_000;

export function OccasionsScreen({
  recipes,
  names,
  sections = {},
  kcal = {},
  initial,
  api = serverApi,
}: {
  recipes: readonly ListRecipe[];
  names: Readonly<Record<string, string>>;
  /** The store section of each ingredient, for the categories of the shopping list. */
  sections?: Readonly<Record<string, Section>>;
  /** The kcal of a portion of each recipe, for what each guest gets (`null`: not counted reliably). */
  kcal?: Readonly<Record<string, number | null>>;
  initial: readonly Occasion[];
  api?: OccasionsApi;
}) {
  const enabled = useOption("occasions");
  const [occasions, setOccasions] = useState<Occasion[]>([...initial]);
  const [loaded, setLoaded] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [today, setToday] = useState("2000-01-01");
  const [problem, setProblem] = useState<string | null>(null);
  const [moved, setMoved] = useState(false);
  const current = useRef(occasions);
  const pending = useRef(0);
  const chain = useRef<Promise<unknown>>(Promise.resolve());

  const byId = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes]);

  const apply = useCallback((next: Occasion[]) => {
    current.current = next;
    setOccasions(next);
  }, []);

  /** Fetches what the household has now; not while a change of ours is on its way. */
  const refresh = useCallback(async () => {
    if (pending.current > 0) return;
    const answer = await api.load();
    if (answer.ok && pending.current === 0) apply(answer.data);
  }, [api, apply]);

  /** Sends one piece of work to the database after the ones before it; a failure is said and the household's version fetched back. */
  const enqueue = useCallback(
    (work: () => Promise<Result<null>>) => {
      pending.current += 1;
      chain.current = chain.current.then(async () => {
        try {
          const answer = await work();
          if (!answer.ok) {
            setProblem(errorMessages[answer.error.code] ?? errorMessages.occasions_save_failed);
            pending.current -= 1;
            await refresh();
            return;
          }
          setProblem(null);
        } catch {
          setProblem(errorMessages.occasions_save_failed);
        }
        pending.current = Math.max(0, pending.current - 1);
      });
    },
    [refresh],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(todayText());
    setLoaded(true);
  }, []);

  // Occasions kept on this device before they were the household's: moved up once, then forgotten here.
  useEffect(() => {
    const local = readOccasions();
    if (local.length === 0) return;
    const known = new Set(initial.map((entry) => entry.id));
    const ids = new Set(recipes.map((recipe) => recipe.id));
    const fresh = local.filter((entry) => !known.has(entry.id)).map((entry) => ({
      ...entry,
      id: isUuid(entry.id) ? entry.id : newId(),
      dishes: entry.dishes.map((dish) => ({ ...dish, id: isUuid(dish.id) ? dish.id : newId(), recipeId: dish.recipeId !== null && ids.has(dish.recipeId) ? dish.recipeId : null })),
    }));
    for (const entry of fresh) {
      const change = diffOccasion(null, entry);
      if (change) enqueue(() => api.save(change));
    }
    enqueue(async () => {
      try {
        localStorage.removeItem(occasionsStorageKey);
      } catch {
        // Blocked storage: it is tried again next time and the rows are already there.
      }
      return { ok: true, data: null } as Result<null>;
    });
    if (fresh.length > 0) {
      apply([...fresh, ...current.current]);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMoved(true);
    }
    // Once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Another member's changes: when the page comes back into view, and every so often while it is open.
  useEffect(() => {
    const again = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const timer = setInterval(again, refreshMs);
    document.addEventListener("visibilitychange", again);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", again);
    };
  }, [refresh]);

  function create(occasion: Occasion) {
    apply([occasion, ...current.current]);
    const change = diffOccasion(null, occasion);
    if (change) enqueue(() => api.save(change));
  }
  const update = (occasion: Occasion) => {
    const before = current.current.find((entry) => entry.id === occasion.id) ?? null;
    apply(current.current.map((entry) => (entry.id === occasion.id ? occasion : entry)));
    const change = diffOccasion(before, occasion);
    if (change) enqueue(() => api.save(change));
  };
  const remove = (id: string) => {
    apply(current.current.filter((entry) => entry.id !== id));
    enqueue(() => api.remove(id));
  };

  if (!loaded) return null;
  if (!enabled) {
    return (
      <Notice
        action={
          <Link href="/installningar/tillval" className="inline-flex min-h-tap items-center pl-3 font-semibold underline">
            Öppna Tillval
          </Link>
        }
      >
        Högtider är avstängt. Slå på det under Inställningar, Tillval.
      </Notice>
    );
  }

  const open = occasions.find((entry) => entry.id === openId) ?? null;
  const underWay = occasions.filter((entry) => entry.status !== "archived");
  const archived = occasions.filter((entry) => entry.status === "archived");
  if (open) {
    return (
      <>
        {problem ? <Notice role="alert">{problem}</Notice> : null}
      <OccasionView
        occasion={open}
        recipes={recipes}
        byId={byId}
        names={names}
        sections={sections}
        kcal={kcal}
        today={today}
        onChange={update}
        onBack={() => setOpenId(null)}
        onCopy={() => {
          const again = copyOccasion(open, today);
          create(again);
          setOpenId(again.id);
        }}
        onDelete={() => {
          remove(open.id);
          setOpenId(null);
        }}
      />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4" data-testid="occasions">
      <p className="text-body text-ink-2">
        Planera ett julbord, påskbord eller midsommar för sig, utan veckodagar. Börja i god tid, pausa när du vill och ta upp det igen. När det är dags får du en egen inköpslista och en lagningslista.
      </p>
      {moved ? <Notice role="status">Högtiderna som låg på den här enheten har flyttats till hushållet.</Notice> : null}
      {problem ? <Notice role="alert">{problem}</Notice> : null}
      {occasions.length === 0 ? <p className="text-body text-ink-2">Du har ingen högtid än.</p> : null}
      {occasions.length > 0 && underWay.length === 0 ? <p className="text-body text-ink-2">Inget pågår just nu. Starta en ny, eller ta fram en ur arkivet.</p> : null}
      <ul className="flex flex-col gap-3" data-testid="occasion-list">
        {underWay.map((occasion) => (
          <li key={occasion.id}>
            <button type="button" onClick={() => setOpenId(occasion.id)} className={`${cardClasses} w-full text-left ${occasion.status === "paused" ? "opacity-70" : ""}`} data-testid="occasion-card">
              <span className="flex items-center gap-3">
                <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-mint text-[1.75rem]">
                  {kindOf(occasion.type).emoji}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-row-title font-semibold text-ink">{occasion.name}</span>
                    <span className="shrink-0 rounded-pill bg-fill px-2.5 py-0.5 text-meta font-semibold text-ink-2">{statusLabels[occasion.status]}</span>
                  </span>
                  <span className="text-meta text-ink-2">{occasion.date ? `${dateText(occasion.date)}, ${untilText(occasion.date, today)}` : "Inget datum än"}</span>
                  <span className="text-meta text-ink-2">
                    {occasion.guests} gäster · {occasion.dishes.length} {occasion.dishes.length === 1 ? "rätt" : "rätter"}
                  </span>
                </span>
              </span>
              <Growing occasion={occasion} />
            </button>
          </li>
        ))}
      </ul>
      {archived.length > 0 ? (
        <details className="flex flex-col gap-3" data-testid="occasion-archive">
          <summary className="min-h-tap cursor-pointer py-2 text-row-title font-semibold text-ink-2">Arkiv ({archived.length})</summary>
          <ul className="flex flex-col gap-3">
            {archived.map((occasion) => (
              <li key={occasion.id}>
                <button type="button" onClick={() => setOpenId(occasion.id)} className={`${cardClasses} w-full text-left ${occasion.status === "paused" ? "opacity-70" : ""}`} data-testid="occasion-card">
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-mint text-[1.75rem]">
                      {kindOf(occasion.type).emoji}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-row-title font-semibold text-ink">{occasion.name}</span>
                        <span className="shrink-0 rounded-pill bg-fill px-2.5 py-0.5 text-meta font-semibold text-ink-2">{statusLabels[occasion.status]}</span>
                      </span>
                      <span className="text-meta text-ink-2">{occasion.date ? `${dateText(occasion.date)}, ${untilText(occasion.date, today)}` : "Inget datum än"}</span>
                      <span className="text-meta text-ink-2">
                        {occasion.guests} gäster · {occasion.dishes.length} {occasion.dishes.length === 1 ? "rätt" : "rätter"}
                      </span>
                    </span>
                  </span>
                  <Growing occasion={occasion} />
                </button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <Button fullWidth onClick={() => setCreating(true)} disabled={occasions.length >= maxOccasions} data-testid="occasion-start">
        <PlusIcon size={22} />
        Starta en högtid
      </Button>
      <NewOccasionSheet
        open={creating}
        today={today}
        onClose={() => setCreating(false)}
        onCreate={(occasion) => {
          create(occasion);
          setCreating(false);
          setOpenId(occasion.id);
        }}
      />
    </div>
  );
}

/** "Starta en högtid": which feast, the day (suggested), the guests. */
function NewOccasionSheet({ open, today, onClose, onCreate }: { open: boolean; today: string; onClose: () => void; onCreate: (occasion: Occasion) => void }) {
  const [type, setType] = useState<OccasionType>("jul");
  const [date, setDate] = useState<string>("");
  const [guests, setGuests] = useState(8);
  const [name, setName] = useState("");
  const suggestion = suggestedDate(type, today);
  const shownDate = date !== "" ? date : (suggestion ?? "");
  return (
    <Sheet open={open} onClose={onClose} title="Starta en högtid" closeLabel="Avbryt">
      <div className="flex flex-col gap-4">
        <ChipRow role="radiogroup" aria-label="Vilken högtid" data-testid="new-occasion-type">
          {occasionKinds.map((kind) => (
            <Chip
              key={kind.id}
              role="radio"
              aria-checked={type === kind.id}
              selected={type === kind.id}
              onClick={() => {
                setType(kind.id);
                setDate("");
              }}
            >
              {kind.label}
            </Chip>
          ))}
        </ChipRow>
        <div className="flex flex-col gap-1">
          <FieldLabel htmlFor="occasion-name">Namn</FieldLabel>
          <Input id="occasion-name" value={name} placeholder={kindOf(type).name} maxLength={40} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <FieldLabel htmlFor="occasion-date" optional={suggestion === null}>
            Dag
          </FieldLabel>
          <Input id="occasion-date" type="date" value={shownDate} onChange={(event) => setDate(event.target.value)} />
          {suggestion ? <p className="text-meta text-ink-2">Förslag: {dateText(suggestion)}. Ändra om ni firar en annan dag.</p> : null}
        </div>
        <GuestsStepper guests={guests} onChange={setGuests} />
        <Button
          fullWidth
          onClick={() => onCreate(newOccasion({ type, name, date: isDate(shownDate) ? shownDate : null, guests }))}
          data-testid="occasion-create"
        >
          Börja planera
        </Button>
      </div>
    </Sheet>
  );
}

/** What each guest gets if everything is eaten, about, in kcal. Said with care: the amounts are a guess and not every dish is counted. */
function KcalLine({ occasion, kcal }: { occasion: Occasion; kcal: Readonly<Record<string, number | null>> }) {
  const { kcal: total, known, missing } = kcalPerGuest(occasion, kcal);
  if (known === 0) return null;
  return (
    <p className="rounded-lg bg-surface px-4 py-3 text-meta text-ink-2" data-testid="occasion-kcal">
      <span className="text-body font-semibold text-ink">Cirka {total.toLocaleString("sv-SE")} kcal per gäst</span> om man äter upp allt av det du planerat.
      {missing > 0 ? ` ${missing === 1 ? "En rätt" : `${missing} rätter`} saknas i siffran (ingen säker näringsuppgift).` : ""} Det är en uppskattning.
    </p>
  );
}

/** How far the table has come: a bar with a tick for each part that has a dish, and in words which parts are still empty. */
function Growing({ occasion }: { occasion: Occasion }) {
  const parts = kindOf(occasion.type).courses;
  const filled = parts.filter((course) => dishesOf(occasion, course).length > 0);
  const empty = parts.filter((course) => dishesOf(occasion, course).length === 0);
  return (
    <span className="flex flex-col gap-1" data-testid="occasion-growing">
      <span aria-hidden="true" className="flex gap-1">
        {parts.map((course) => (
          <span key={course} className={`h-2 flex-1 rounded-pill ${dishesOf(occasion, course).length > 0 ? "bg-accent" : "bg-fill"}`} />
        ))}
      </span>
      <span className="text-meta text-ink-2">
        {filled.length} av {parts.length} delar har rätter{empty.length > 0 && filled.length > 0 ? `. Saknas: ${empty.map((course) => courses[course].label.toLowerCase()).join(", ")}` : ""}
      </span>
    </span>
  );
}

/** The top of an occasion: its feast, the days left and who is coming, in one warm card. */
function Hero({ occasion, today }: { occasion: Occasion; today: string }) {
  const days = occasion.date ? daysUntil(occasion.date, today) : null;
  return (
    <section className="flex flex-col gap-3 rounded-lg bg-mint p-4" data-testid="occasion-hero">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface text-[2rem]">
          {kindOf(occasion.type).emoji}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="truncate text-section-title text-mint-ink">{occasion.name}</h2>
          <p className="text-meta text-mint-ink">{occasion.date ? dateText(occasion.date) : "Inget datum än"}</p>
        </div>
        {days !== null && days >= 0 ? (
          <div className="flex shrink-0 flex-col items-center rounded-lg bg-surface px-3 py-1.5" data-testid="occasion-countdown">
            <span className="text-[1.5rem] leading-7 font-semibold tabular-nums text-ink">{days}</span>
            <span className="text-badge text-ink-2">{days === 1 ? "dag kvar" : "dagar kvar"}</span>
          </div>
        ) : null}
      </div>
      <Growing occasion={occasion} />
      <p className="flex items-center gap-1.5 text-meta text-mint-ink" data-testid="occasion-shared">
        <UsersIcon size={16} />
        Hela hushållet ser och kan ändra planen. Det ni lägger till dyker upp hos alla inom några sekunder.
      </p>
    </section>
  );
}

function GuestsStepper({ guests, onChange, disabled = false }: { guests: number; onChange: (guests: number) => void; disabled?: boolean }) {
  const button = "flex size-tap items-center justify-center rounded-full bg-fill text-ink disabled:opacity-40";
  return (
    <div className="flex items-center justify-between gap-3" data-testid="guests">
      <span className="text-body text-ink">Antal gäster</span>
      <span className="flex items-center gap-2">
        <button type="button" className={button} aria-label="Färre gäster" disabled={disabled || guests <= 1} onClick={() => onChange(clampGuests(guests - 1))}>
          <MinusIcon size={20} />
        </button>
        <span className="w-10 text-center text-row-title font-semibold tabular-nums" aria-live="polite" data-testid="guests-count">
          {guests}
        </span>
        <button type="button" className={button} aria-label="Fler gäster" disabled={disabled} onClick={() => onChange(clampGuests(guests + 1))}>
          <PlusIcon size={20} />
        </button>
      </span>
    </div>
  );
}

function OccasionView({
  occasion,
  recipes,
  byId,
  names,
  sections,
  kcal,
  today,
  onChange,
  onBack,
  onCopy,
  onDelete,
}: {
  occasion: Occasion;
  recipes: readonly ListRecipe[];
  byId: ReadonlyMap<string, ListRecipe>;
  names: Readonly<Record<string, string>>;
  sections: Readonly<Record<string, Section>>;
  kcal: Readonly<Record<string, number | null>>;
  today: string;
  onChange: (occasion: Occasion) => void;
  onBack: () => void;
  onCopy: () => void;
  onDelete: () => void;
}) {
  const [view, setView] = useState<View>("dishes");
  const [picking, setPicking] = useState<Course | null>(null);
  const [removed, setRemoved] = useState<OccasionDish | null>(null);
  const [asking, setAsking] = useState(false);
  const editable = isEditable(occasion);
  const kind = kindOf(occasion.type);
  const paused = occasion.status === "paused";

  return (
    <div className="flex flex-col gap-4" data-testid="occasion-view">
      <div className="flex items-center justify-between gap-2">
        <Button variant="compact" onClick={onBack} data-testid="occasion-back">
          Alla högtider
        </Button>
        <span className="rounded-pill bg-fill px-2.5 py-0.5 text-meta font-semibold text-ink-2" data-testid="occasion-status">
          {statusLabels[occasion.status]}
        </span>
      </div>
      <Hero occasion={occasion} today={today} />
      <ChipRow role="tablist" aria-label="Högtid" data-testid="occasion-tabs">
        {(Object.keys(viewLabels) as View[]).map((entry) => (
          <Chip key={entry} role="tab" aria-selected={view === entry} selected={view === entry} onClick={() => setView(entry)} data-testid={`occasion-tab-${entry}`}>
            {viewLabels[entry]}
          </Chip>
        ))}
      </ChipRow>

      {paused ? (
        <Notice>
          Pausad: inget har försvunnit. Ta upp den igen när du vill fortsätta.
          <span className="mt-2 block">
            <Button variant="compact-primary" onClick={() => onChange({ ...occasion, status: "planning" })} data-testid="occasion-resume">
              Fortsätt planera
            </Button>
          </span>
        </Notice>
      ) : null}

      {view === "dishes" ? (
        <>
          <section className={cardClasses}>
            <GuestsStepper guests={occasion.guests} disabled={!editable || paused} onChange={(guests) => onChange({ ...occasion, guests })} />
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor="occasion-day">Dag</FieldLabel>
              <Input id="occasion-day" type="date" value={occasion.date ?? ""} disabled={!editable || paused} onChange={(event) => onChange({ ...occasion, date: isDate(event.target.value) ? event.target.value : null })} />
            </div>
          </section>
          {kind.courses.map((course) => (
            <section key={course} className="flex flex-col gap-2" aria-labelledby={`course-${course}`} data-testid={`course-${course}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 id={`course-${course}`} className="flex min-w-0 items-center gap-2 text-row-title font-semibold text-ink">
                  <span aria-hidden="true" className="text-[1.25rem]">
                    {courses[course].emoji}
                  </span>
                  {courses[course].label}
                  <span aria-hidden="true" className="rounded-pill bg-fill px-2 py-0.5 text-badge font-semibold text-ink-2">{dishesOf(occasion, course).length}</span>
                </h3>
                {editable && !paused ? (
                  <button
                    type="button"
                    aria-label={`Lägg till rätt: ${courses[course].label}`}
                    aria-haspopup="dialog"
                    onClick={() => setPicking(course)}
                    data-testid={`add-${course}`}
                    className="flex size-tap shrink-0 items-center justify-center rounded-full text-accent"
                  >
                    <PlusIcon size={26} />
                  </button>
                ) : null}
              </div>
              <ul className="flex flex-col rounded-lg bg-surface">
                {dishesOf(occasion, course).map((dish) => (
                  <li key={dish.id} className="flex min-h-14 flex-col gap-1 border-t border-hairline px-4 py-2 first:border-t-0">
                    <span className="flex items-center gap-3">
                      <RecipeImage src={byId.get(dish.recipeId ?? "")?.imageUrl ?? null} dish={byId.get(dish.recipeId ?? "")?.dish} title={dish.title} artSize={32} className="size-11 shrink-0 rounded-[10px]" />
                      {dish.recipeId ? (
                        <Link href={`/recept/${dish.recipeId}`} className="min-w-0 flex-1 truncate text-row-title text-ink">
                          {dish.title}
                        </Link>
                      ) : (
                        <span className="min-w-0 flex-1 truncate text-row-title text-ink">{dish.title}</span>
                      )}
                      {editable && !paused ? (
                        <button
                          type="button"
                          aria-label={`Ta bort ${dish.title}`}
                          data-testid="dish-remove"
                          className="flex size-tap shrink-0 items-center justify-center rounded-md text-ink-2 hover:bg-hairline"
                          onClick={() => {
                            onChange(withoutDish(occasion, dish.id));
                            setRemoved(dish);
                          }}
                        >
                          <TrashIcon size={20} />
                        </button>
                      ) : null}
                    </span>
                    {(() => {
                      const advice = editable && !paused ? dishAdvice(occasion, dish) : null;
                      return advice ? (
                        <p className={`text-meta ${advice.kind === "fresh" ? "text-ink" : "text-ink-2"}`} data-testid={`dish-advice-${advice.kind}`}>
                          {advice.kind === "fresh" ? "⚠️ " : "💡 "}
                          {advice.text}
                        </p>
                      ) : null;
                    })()}
                    <span className="flex flex-wrap items-center gap-2 text-meta text-ink-2">
                      <span data-testid="dish-portions">{portionsText(occasion, dish)}</span>
                      {editable && !paused ? (
                        <select
                          aria-label={`Mängd per gäst för ${dish.title}`}
                          value={dish.perGuest}
                          onChange={(event) => onChange(changeDish(occasion, dish.id, { perGuest: Number(event.target.value) }))}
                          className="h-8 rounded-md border border-border bg-surface px-2 text-meta text-ink"
                        >
                          {[...new Set([...perGuestChoices, dish.perGuest])]
                            .sort((a, b) => a - b)
                            .map((choice) => (
                              <option key={choice} value={choice}>
                                {`${String(choice).replace(".", ",")} per gäst${choice === 1.5 ? " (favorit)" : choice === 2 ? " (dubbelt)" : ""}`}
                              </option>
                            ))}
                        </select>
                      ) : null}
                    </span>
                  </li>
                ))}
                {courseWarning(occasion, course) ? (
                  <li className="px-4 py-3 text-meta text-ink" data-testid="course-warning">
                    ⚠️ {courseWarning(occasion, course)}
                  </li>
                ) : null}
                {dishesOf(occasion, course).length === 0 ? (
                  <li className="px-4 py-4 text-meta text-ink-3">
                    {editable && !paused ? `Här kan ${courses[course].label.toLowerCase()} stå. Tryck på + här ovanför.` : "Inget här"}
                  </li>
                ) : null}
              </ul>
            </section>
          ))}
          {removed ? (
            <div className="flex items-center justify-between gap-3 rounded-lg bg-mint px-4 py-2" role="status" data-testid="dish-removed">
              <span className="text-body text-mint-ink">Tog bort {removed.title}.</span>
              <Button
                variant="compact"
                onClick={() => {
                  onChange({ ...occasion, dishes: [...occasion.dishes, removed] });
                  setRemoved(null);
                }}
                data-testid="dish-undo"
              >
                Ångra
              </Button>
            </div>
          ) : null}
        </>
      ) : null}

      {view === "dishes" && occasion.dishes.length > 0 && Object.keys(kcal).length > 0 ? <KcalLine occasion={occasion} kcal={kcal} /> : null}
      {view === "list" ? <ShoppingView occasion={occasion} byId={byId} names={names} sections={sections} onChange={onChange} /> : null}
      {view === "cook" ? <CookView occasion={occasion} today={today} editable={editable && !paused} onChange={onChange} /> : null}

      <section className="flex flex-col gap-2 border-t border-hairline pt-4">
        {!paused && occasion.status === "planning" ? (
          <>
            <Button variant="secondary" fullWidth onClick={() => onChange({ ...occasion, status: "locked" })} data-testid="occasion-lock">
              <LockIcon size={20} />
              Lås planen
            </Button>
            <Button variant="quiet" fullWidth onClick={() => onChange({ ...occasion, status: "paused" })} data-testid="occasion-pause">
              Pausa
            </Button>
          </>
        ) : null}
        {occasion.status === "archived" ? (
          <>
            <p className="text-meta text-ink-2">Arkiverad: ligger undan och syns inte i Matsedel. Allt finns kvar. Ta fram den igen, eller gör en kopia att planera nästa gång utifrån.</p>
            <Button variant="secondary" fullWidth onClick={() => onChange({ ...occasion, status: "planning" })} data-testid="occasion-unarchive">
              Ta fram igen
            </Button>
          </>
        ) : null}
        {occasion.status === "locked" ? (
          <>
            <p className="text-meta text-ink-2">Låst: rätter och portioner ligger fast. Inköpslistan och lagningslistan finns kvar att bocka av.</p>
            <Button variant="secondary" fullWidth onClick={() => onChange({ ...occasion, status: "planning" })} data-testid="occasion-unlock">
              <LockOpenIcon size={20} />
              Lås upp
            </Button>
          </>
        ) : null}
        {occasion.status !== "archived" ? (
          <Button variant="secondary" fullWidth onClick={() => onChange({ ...occasion, status: "archived" })} data-testid="occasion-archive-it">
            Klar: lägg i arkivet
          </Button>
        ) : null}
        <Button variant="secondary" fullWidth onClick={onCopy} data-testid="occasion-copy">
          Planera igen: gör en kopia
        </Button>
        <p className="text-meta text-ink-2">Samma rätter, gäster och mängder med ett nytt datum, och inget är bockat. Det här bordet ligger kvar som det är.</p>
        {asking ? (
          <div className="flex flex-col gap-2" data-testid="occasion-delete-ask">
            <p className="text-body text-ink">Ta bort {occasion.name} för gott? Recepten finns kvar, men planen försvinner. Vill du spara den till nästa gång, lägg den i arkivet i stället.</p>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => setAsking(false)}>
                Behåll
              </Button>
              <Button variant="danger-confirm" onClick={onDelete} data-testid="occasion-delete-yes">
                Ta bort
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="danger" fullWidth onClick={() => setAsking(true)} data-testid="occasion-delete">
            Ta bort högtiden
          </Button>
        )}
      </section>

      <RecipePicker
        open={picking !== null}
        course={picking}
        type={occasion.type}
        recipes={recipes}
        onClose={() => setPicking(null)}
        onPick={(recipe) => {
          if (picking) onChange(withDish(occasion, recipe, picking));
          setRemoved(null);
        }}
        taken={new Set(occasion.dishes.flatMap((dish) => (dish.recipeId ? [dish.recipeId] : [])))}
      />
    </div>
  );
}

/** "Lägg till rätt": the household's recipes, the ones that fit the feast first, never any hidden. */
function RecipePicker({
  open,
  course,
  type,
  recipes,
  taken,
  onClose,
  onPick,
}: {
  open: boolean;
  course: Course | null;
  type: OccasionType;
  recipes: readonly ListRecipe[];
  taken: ReadonlySet<string>;
  onClose: () => void;
  onPick: (recipe: ListRecipe) => void;
}) {
  const [query, setQuery] = useState("");
  const sorted = useMemo(() => {
    const text = query.trim().toLowerCase();
    const list = recipes.filter((recipe) => text === "" || recipe.title.toLowerCase().includes(text));
    // The best fit first: both the feast and this part of the table, then the feast, then the part of the table, then the rest.
    return list
      .map((recipe, index) => ({ recipe, index, score: suggestionScore(type, course, recipe.title) }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map(({ recipe }) => recipe)
      .slice(0, 100);
  }, [recipes, query, type, course]);
  const suggested = query.trim() === "" ? sorted.filter((recipe) => suggestionScore(type, course, recipe.title) > 0).length : 0;
  return (
    <Sheet open={open} onClose={onClose} title={course ? `Lägg till: ${courses[course].label}` : "Lägg till rätt"} closeLabel="Klar">
      <div className="flex flex-col gap-3">
        <Input aria-label="Sök recept" placeholder="Sök recept" value={query} onChange={(event) => setQuery(event.target.value)} data-testid="picker-search" />
        {recipes.length === 0 ? (
          <p className="text-body text-ink-2">
            Du har inga recept än. <Link href="/recept" className="font-semibold underline">Öppna Recept</Link> och lägg till några.
          </p>
        ) : null}
        {recipes.length > 0 && query.trim() === "" ? (
          <p className="text-meta text-ink-2" data-testid="picker-suggestions">
            {suggested > 0
              ? `${suggested} av dina recept passar ${course ? courses[course].label.toLowerCase() : "bordet"} till ${kindOf(type).label.toLowerCase()}. De ligger först.`
              : `Inget av dina recept ser ut att passa ${course ? courses[course].label.toLowerCase() : "bordet"} till ${kindOf(type).label.toLowerCase()} än. Sök bland alla, eller lägg till ett recept i Recept.`}
          </p>
        ) : null}
        <ul className="flex flex-col rounded-lg bg-surface" data-testid="picker-list">
          {sorted.map((recipe) => {
            const feasts = feastsOf(recipe.title);
            const isTaken = taken.has(recipe.id);
            return (
              <li key={recipe.id} className="flex min-h-14 items-center gap-3 border-t border-hairline py-1.5 pr-1 pl-3 first:border-t-0">
                <RecipeImage src={recipe.imageUrl ?? null} dish={recipe.dish} title={recipe.title} artSize={32} className="size-11 shrink-0 rounded-[10px]" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-row-title text-ink">{recipe.title}</span>
                  {suggestionScore(type, course, recipe.title) === 3 ? <span className="text-badge text-accent" data-testid="picker-best">Passar {course ? courses[course].label.toLowerCase() : "bordet"} till {kindOf(type).label.toLowerCase()}</span> : fitsFeast(type, recipe.title) ? <span className="text-badge text-accent">Passar {kindOf(type).label.toLowerCase()}</span> : feasts.length > 0 ? <span className="text-badge text-ink-3">Passar {feasts.map((id) => kindOf(id).label.toLowerCase()).join(", ")}</span> : null}
                </span>
                <button
                  type="button"
                  aria-label={isTaken ? `${recipe.title} finns redan, lägg till igen` : `Lägg till ${recipe.title}`}
                  onClick={() => onPick(recipe)}
                  className="flex size-tap shrink-0 items-center justify-center rounded-md text-accent hover:bg-hairline"
                >
                  {isTaken ? <CheckIcon size={22} /> : <PlusIcon size={22} />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Sheet>
  );
}

function ShoppingView({
  occasion,
  byId,
  names,
  sections,
  onChange,
}: {
  occasion: Occasion;
  byId: ReadonlyMap<string, ListRecipe>;
  names: Readonly<Record<string, string>>;
  sections: Readonly<Record<string, Section>>;
  onChange: (occasion: Occasion) => void;
}) {
  const { lines, missing } = useMemo(() => shoppingList(occasion, byId, names, sections), [occasion, byId, names, sections]);
  const left = lines.filter((line) => !line.checked).length;
  // As in the household's shopping list: the lines left under their categories, the ticked ones last, in "I korgen".
  const groups = CATEGORIES.flatMap((category) => {
    const inCategory = lines.filter((line) => !line.checked && line.category === category);
    return inCategory.length > 0 ? [{ category, lines: inCategory }] : [];
  });
  const inBasket = CATEGORIES.flatMap((category) => lines.filter((line) => line.checked && line.category === category));
  const [text, setText] = useState("");
  const [removedNote, setRemovedNote] = useState<{ label: string; before: Occasion } | null>(null);
  const hidden = removedKeys(occasion).size;
  const take = (line: (typeof lines)[number]) => {
    setRemovedNote({ label: line.label, before: occasion });
    onChange(withoutLine(occasion, line.key));
  };
  const row = (line: (typeof lines)[number]) => (
    <li key={line.key} data-testid="shopping-line" data-checked={line.checked}>
      <SwipeRow actionLabel="Ta bort" actionName={`Svep bort ${line.label}`} onAction={() => take(line)}>
      <ListRow
        as="div"
        title={line.label}
        meta={line.from.join(", ")}
        plain
        oneLine
        crossedOut={line.checked}
        srStatus={line.checked ? "i korgen" : undefined}
        leading={<CheckCircle checked={line.checked} onCheckedChange={() => onChange(toggleChecked(occasion, line.key))} label={line.amount ? `${line.label}, ${line.amount}` : line.label} />}
        trailing={line.amount ? <span className={`pr-3 text-right text-[0.9375rem] leading-5 whitespace-nowrap ${line.checked ? "text-ink-3 line-through" : "text-ink-2"}`}>{line.amount}</span> : undefined}
        onPress={() => onChange(toggleChecked(occasion, line.key))}
        pressProps={{ "data-testid": "shopping-line-name" }}
      />
      </SwipeRow>
    </li>
  );
  return (
    <section className="flex flex-col gap-4" data-testid="occasion-shopping">
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onChange(withOwnItem(occasion, text));
          setText("");
        }}
      >
        <Input aria-label="Lägg till egen vara" placeholder="Lägg till egen vara, till exempel glögg" value={text} maxLength={60} onChange={(event) => setText(event.target.value)} data-testid="own-item-input" />
        <button
          type="submit"
          aria-label="Lägg till"
          disabled={text.trim() === ""}
          data-testid="own-item-add"
          className="flex size-tap shrink-0 items-center justify-center rounded-full text-accent disabled:opacity-40"
        >
          <PlusIcon size={26} />
        </button>
      </form>
      {lines.length > 0 ? (
        <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-pill bg-fill">
          <div className="h-full rounded-pill bg-accent transition-[width]" style={{ width: `${((lines.length - left) / lines.length) * 100}%` }} />
        </div>
      ) : null}
      <p className="text-meta text-ink-2" data-testid="shopping-count">
        {lines.length === 0 ? "Lägg till rätter så räknas inköpslistan ut för dina gäster." : `${left} av ${lines.length} kvar att köpa, för ${occasion.guests} gäster. Det här är bara det här bordet, inte veckans lista.`}
      </p>
      {missing.length > 0 ? <Notice role="status">Recepten finns inte längre: {missing.join(", ")}.</Notice> : null}
      {groups.map(({ category, lines: inGroup }) => (
        <div key={category} className="flex flex-col gap-2" data-testid="list-category">
          <CategoryHeader id={`occ-cat-${category}`} category={category} count={inGroup.length} showCount={false} />
          <ListGroup labelledBy={`occ-cat-${category}`} inset={56} className="@container">
            {inGroup.map(row)}
          </ListGroup>
        </div>
      ))}
      {inBasket.length > 0 ? (
        <div className="flex flex-col gap-2" data-testid="list-basket">
          <h3 id="occ-basket" className="text-section-label text-ink-2">
            I korgen ({inBasket.length})
          </h3>
          <ListGroup labelledBy="occ-basket" inset={56} className="@container">
            {inBasket.map(row)}
          </ListGroup>
        </div>
      ) : null}
      {removedNote ? (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-mint px-4 py-2" role="status" data-testid="line-removed">
          <span className="min-w-0 truncate text-body text-mint-ink">Tog bort {removedNote.label}.</span>
          <Button
            variant="compact"
            onClick={() => {
              onChange(removedNote.before);
              setRemovedNote(null);
            }}
            data-testid="line-undo"
          >
            Ångra
          </Button>
        </div>
      ) : null}
      {inBasket.length > 0 ? (
        <div className="flex flex-col gap-1">
          <Button
            variant="compact-primary"
            fullWidth
            onClick={() => {
              setRemovedNote({ label: `${inBasket.length} varor i korgen`, before: occasion });
              onChange(withoutTicked(occasion, inBasket.map((line) => line.key)));
            }}
            data-testid="shopping-done"
          >
            Klart med handlingen ({inBasket.length})
          </Button>
          <p className="text-meta text-ink-2">Tar bort det som ligger i korgen från listan. Ångra finns kvar en stund, och Visa borttagna tar tillbaka det.</p>
        </div>
      ) : null}
      {hidden > 0 ? (
        <Button variant="quiet" fullWidth onClick={() => onChange(restoreLines(occasion))} data-testid="shopping-restore">
          Visa borttagna ({hidden})
        </Button>
      ) : null}
      {hasTicks(occasion) ? (
        <Button variant="quiet" fullWidth onClick={() => onChange(withoutTicks(occasion))} data-testid="shopping-reset">
          Bocka av allt igen
        </Button>
      ) : null}
    </section>
  );
}

function CookView({ occasion, today, editable, onChange }: { occasion: Occasion; today: string; editable: boolean; onChange: (occasion: Occasion) => void }) {
  const plan = prepPlan(occasion);
  return (
    <section className="flex flex-col gap-4" data-testid="occasion-cook">
      {plan.length === 0 ? <p className="text-meta text-ink-2">Lägg till rätter så ordnas de här efter när de ska lagas.</p> : <p className="text-meta text-ink-2">Det som kan göras i förväg först. Välj när varje rätt lagas.</p>}
      {plan.map((day) => (
        <div key={day.days} className="flex flex-col gap-2" data-testid="cook-day">
          <h3 className="text-section-label text-ink-2">
            {prepDaysText(day.days)}
            {day.date ? `, ${dateText(day.date)}${daysUntil(day.date, today) < 0 ? " (har varit)" : ""}` : ""}
          </h3>
          <ul className="flex flex-col rounded-lg bg-surface">
            {day.dishes.map((dish) => (
              <li key={dish.id} className="flex min-h-14 items-center gap-2 border-t border-hairline px-4 py-2 first:border-t-0">
                <span className="flex min-w-0 flex-1 flex-col">
                  {dish.recipeId ? (
                    <Link href={`/recept/${dish.recipeId}`} className="truncate text-row-title text-ink">
                      {dish.title}
                    </Link>
                  ) : (
                    <span className="truncate text-row-title text-ink">{dish.title}</span>
                  )}
                  <span className="text-meta text-ink-2">
                    {courses[dish.course].label}, {portionsText(occasion, dish)}
                  </span>
                </span>
                {editable ? (
                  <select
                    aria-label={`När ${dish.title} lagas`}
                    value={dish.prepDays}
                    onChange={(event) => onChange(changeDish(occasion, dish.id, { prepDays: Number(event.target.value) }))}
                    className="h-9 rounded-md border border-border bg-surface px-2 text-meta text-ink"
                  >
                    {[...new Set([...prepDayChoices, dish.prepDays])]
                      .sort((a, b) => a - b)
                      .map((choice) => (
                        <option key={choice} value={choice}>
                          {prepDaysText(choice)}
                        </option>
                      ))}
                  </select>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
