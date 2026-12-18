"use client";

import type { ReactNode } from "react";
import { ChevronLeftIcon } from "@/components/icons";

// Språkträning's start page and the bar over every other page of it: small tiles that say what they are and how many, in
// a grid, and a bar with "‹ Start" and the name of the page. One way to move about, the same everywhere.

type Tone = "mint" | "sky" | "sand";

const toneClasses: Record<Tone, string> = { mint: "bg-mint text-mint-ink", sky: "bg-sky text-sky-ink", sand: "bg-sand text-sand-ink" };

/** A small figure with its name: the state of things at a glance. */
export function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg bg-surface py-2" data-testid="words-stat">
      <span className="text-[1.25rem] leading-6 font-semibold text-ink tabular-nums">{value}</span>
      <span className="text-badge text-ink-2">{label}</span>
    </div>
  );
}

/** A tile in the grid: an icon, what it does and a line of how much; 56 px high. */
export function Tile({
  icon,
  label,
  meta,
  tone = "mint",
  onClick,
  disabled = false,
  testId,
}: {
  icon: ReactNode;
  label: string;
  meta?: string;
  tone?: Tone;
  onClick: () => void;
  disabled?: boolean;
  testId?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className="flex min-h-14 min-w-0 items-center gap-2.5 rounded-lg bg-surface px-2.5 py-2 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:bg-hairline disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-md ${toneClasses[tone]}`}>
        {icon}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-control font-semibold text-ink">{label}</span>
        {meta ? <span className="truncate text-badge text-ink-2">{meta}</span> : null}
      </span>
    </button>
  );
}

/** A group of tiles under a small heading. */
export function Group({ title, children, columns = 2 }: { title: string; children: ReactNode; columns?: 2 | 3 }) {
  return (
    <section className="flex flex-col gap-2" aria-label={title}>
      <h2 className="text-section-label text-ink-2">{title}</h2>
      <div className={`grid gap-2 ${columns === 3 ? "grid-cols-3" : "grid-cols-2"}`}>{children}</div>
    </section>
  );
}

/** The bar over every page but Start: back to Start, and the name of the page. */
export function SectionBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="-mt-1 flex items-center gap-1" data-testid="words-tabs">
      <button type="button" onClick={onBack} data-testid="words-back-start" className="-ml-2 flex min-h-tap items-center gap-0.5 rounded-md px-2 text-control font-medium text-accent">
        <ChevronLeftIcon size={18} />
        Start
      </button>
      <h2 className="min-w-0 flex-1 truncate text-row-title font-semibold text-ink">{title}</h2>
    </div>
  );
}
