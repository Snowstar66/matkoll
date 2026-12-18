"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useOption } from "@/lib/use-option";
import { type Occasion, readOccasions, statusLabels, todayText, untilText } from "../domain/occasions";

/**
 * The way into Högtider from Matsedel, only while the Tillval is on: a card that says what is planned (the nearest
 * feast that is not paused) or invites to start one.
 */
export function OccasionsEntry() {
  const enabled = useOption("occasions");
  const [list, setList] = useState<Occasion[] | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setList(readOccasions()), []);
  if (!enabled || list === null) return null;
  const today = todayText();
  const next = [...list].filter((entry) => entry.status !== "paused").sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"))[0];
  return (
    <Link href="/hogtider" className="flex min-h-14 flex-col justify-center gap-0.5 rounded-lg bg-surface px-4 py-3" data-testid="occasions-entry">
      <span className="text-row-title font-semibold text-ink">Högtider</span>
      <span className="text-meta text-ink-2">
        {next ? `${next.name} ${untilText(next.date, today)} · ${statusLabels[next.status].toLowerCase()}, ${next.dishes.length} rätter` : "Planera julbordet, påsk eller midsommar"}
      </span>
    </Link>
  );
}
