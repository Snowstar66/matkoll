"use client";

import { Chip, ChipRow } from "@/components/chip";
import { StarIcon } from "@/components/icons";
import { TrashButton } from "@/components/trash-button";
import { type HideMode, isShown } from "../domain/cards";
import { languageLabels, type WordLanguage } from "../domain/words";
import { SpeakButton } from "./speak-button";

// The words of a card or of the table, with one side hideable to practise: hide the Swedish word and guess it from the
// word, or hide the word and guess it from the Swedish. A hidden side is opened one row at a time with a tap, or all at
// once with "Visa alla".

type Line = { key: string; word: string; swedish: string; language?: WordLanguage; /** False keeps the bin off this line when `onRemove` is given. */ removable?: boolean };

const hideLabels: { mode: HideMode; label: string }[] = [
  { mode: "none", label: "Visa allt" },
  { mode: "swedish", label: "Göm svenskan" },
  { mode: "word", label: "Göm ordet" },
];

/** The three choices of what to hide, and "Visa alla" while something is hidden and something is still closed. */
export function HideControls({ mode, onMode, canRevealAll, onRevealAll }: { mode: HideMode; onMode: (mode: HideMode) => void; canRevealAll: boolean; onRevealAll: () => void }) {
  return (
    <ChipRow role="radiogroup" aria-label="Göm" data-testid="words-hide">
      {hideLabels.map((entry) => (
        <Chip key={entry.mode} role="radio" aria-checked={mode === entry.mode} selected={mode === entry.mode} onClick={() => onMode(entry.mode)}>
          {entry.label}
        </Chip>
      ))}
      {mode !== "none" && canRevealAll ? (
        <Chip selected={false} action onClick={onRevealAll} data-testid="words-reveal-all">
          Visa alla
        </Chip>
      ) : null}
    </ChipRow>
  );
}

/** One side of a line: the text, or a tap target that opens it. */
function Side({ shown, text, hiddenLabel, onOpen, strong, wrap }: { shown: boolean; text: string; hiddenLabel: string; onOpen: () => void; strong?: boolean; wrap?: boolean }) {
  if (shown) return <span className={`block ${wrap ? "break-words" : "truncate"} ${strong ? "text-row-title text-ink" : "text-meta text-ink-2"}`}>{text}</span>;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={hiddenLabel}
      data-testid="words-hidden"
      className={`block min-h-6 w-full max-w-40 rounded-sm bg-fill text-left text-meta text-ink-3 ${strong ? "py-1" : ""} px-2`}
    >
      Tryck för att visa
    </button>
  );
}

/** The lines of a list of words, with the hidden side closed until it is tapped. `onRemove` puts a bin on each line. */
export function WordRows({
  lines,
  mode,
  opened,
  onOpen,
  onRemove,
  starred,
  onStar,
  showLanguage = false,
  speakLanguage,
  wrap = false,
  testId = "words-list",
}: {
  lines: readonly Line[];
  mode: HideMode;
  opened: ReadonlySet<string>;
  onOpen: (key: string) => void;
  onRemove?: (key: string) => void;
  /** With `onStar`: a star on each line, filled for the keys in `starred` ("det här vill jag lära mig först"). */
  starred?: ReadonlySet<string>;
  onStar?: (key: string) => void;
  showLanguage?: boolean;
  /** Puts a "Lyssna" button on each line, reading the word in this language. */
  speakLanguage?: WordLanguage;
  /** Long lines (phrases) break onto more lines instead of being cut. */
  wrap?: boolean;
  testId?: string;
}) {
  return (
    <ul className="flex flex-col rounded-lg bg-surface" data-testid={testId}>
      {lines.map((line) => (
        <li key={line.key} className="flex min-h-14 items-center gap-3 border-t border-hairline py-1.5 pr-1 pl-4 first:border-t-0">
          <span className="grid min-w-0 flex-1 grid-cols-2 items-center gap-3">
            <span className="min-w-0">
              <Side shown={isShown(mode, "word", line.key, opened)} text={line.word} hiddenLabel={`Visa ordet för ${line.swedish}`} onOpen={() => onOpen(line.key)} strong wrap={wrap} />
              {showLanguage && line.language ? <span className="block truncate text-[0.75rem] leading-4 text-ink-3">{languageLabels[line.language]}</span> : null}
            </span>
            <span className="min-w-0">
              <Side shown={isShown(mode, "swedish", line.key, opened)} text={line.swedish} hiddenLabel={`Visa svenskan för ${line.word}`} onOpen={() => onOpen(line.key)} wrap={wrap} />
            </span>
          </span>
          {speakLanguage && line.word !== "–" ? <SpeakButton word={line.word} language={speakLanguage} /> : null}
          {onStar ? (
            <button
              type="button"
              aria-pressed={starred?.has(line.key) === true}
              aria-label={`Vill lära mig först: ${line.word}`}
              data-testid="words-star"
              onClick={() => onStar(line.key)}
              className="flex size-tap shrink-0 items-center justify-center rounded-md focus-visible:-outline-offset-2 hover:bg-hairline active:bg-hairline"
            >
              <StarIcon size={22} className={starred?.has(line.key) ? undefined : "opacity-30 grayscale"} />
            </button>
          ) : null}
          {onRemove && line.removable !== false ? <TrashButton label={`Ta bort ${line.word}`} onPress={() => onRemove(line.key)} /> : null}
        </li>
      ))}
    </ul>
  );
}
