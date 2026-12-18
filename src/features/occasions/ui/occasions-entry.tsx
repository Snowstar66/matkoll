"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useOption } from "@/lib/use-option";
import { isActive, kindOf, type Occasion, todayText, untilText } from "../domain/occasions";

/**
 * The way into Högtider from Matsedel, only while the Tillval is on: a quiet chip on the row of chips under the week
 * choice, beside "Äter ni ute?", with the symbol of the nearest feast that is not paused and how far away it is; "Högtider"
 * when there is none. The occasions are the household's, so it is read from the database after the page is shown.
 */
export function OccasionsEntry({ occasions }: { occasions?: readonly Occasion[] }) {
  const enabled = useOption("occasions");
  const [list, setList] = useState<readonly Occasion[] | null>(occasions ?? null);
  useEffect(() => {
    // Only read when the Tillval is on: nothing is asked of the database for those who do not use Högtider.
    if (occasions || !enabled) return;
    let cancelled = false;
    void import("../actions/occasions").then(async ({ loadOccasions }) => {
      const answer = await loadOccasions();
      if (!cancelled) setList(answer.ok ? answer.data : []);
    });
    return () => {
      cancelled = true;
    };
  }, [occasions, enabled]);
  if (!enabled) return null;
  const today = todayText();
  // Only what is under way counts: a paused or archived feast is not on the chip.
  // The nearest one first: those still to come by date, then the ones without a date, then the ones whose day has passed.
  const rank = (occasion: Occasion) => (occasion.date === null ? 1 : occasion.date >= today ? 0 : 2);
  const active = [...(list ?? [])]
    .filter(isActive)
    .sort((a, b) => rank(a) - rank(b) || (a.date ?? "").localeCompare(b.date ?? ""));
  const next = active[0];
  const several = active.length > 1;
  return (
    <Link
      href="/hogtider"
      data-testid="occasions-entry"
      className="relative inline-flex min-h-[34px] max-w-full min-w-0 items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1 text-control font-medium text-ink-2 outline-none before:absolute before:inset-x-0 before:-inset-y-[5px] before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span aria-hidden="true" className="text-[1rem] leading-none">
        {next ? kindOf(next.type).emoji : "🎄"}
      </span>
      <span className="truncate">{several ? `Högtider (${active.length})` : next ? `${next.name} ${untilText(next.date, today)}` : "Högtider"}</span>
    </Link>
  );
}
