"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AiWorking } from "@/components/ai-working";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { postAi } from "@/lib/ai-client";
import { downscaleImage } from "@/lib/downscale-image";
import { useOption } from "@/lib/use-option";
import { cardFromThings, type ThingForWords, wordsFromThings } from "../domain/from-things";
import type { WordLanguage } from "../domain/words";
import { type CardStore, openCardStore } from "./card-store";

type Phase = "idle" | "working" | "done";

/**
 * "Använd i Språkträning", in the menu of a förrådskort: the card's photo and its föremål (the names and their boxes are
 * already read) are kept on this phone as a card of glosor, like a photo taken in Språkträning, but with no new reading:
 * only the names are translated, one short text call. Done again it replaces the card it made, so it never doubles.
 * `photoUrl` is the card's photo, and `things` its föremål. Only while the Tillval Språkträning is on.
 */
export function UseCardInTraining({
  cardId,
  title,
  photoUrl,
  things,
  store: given,
}: {
  cardId: string;
  title: string;
  photoUrl: string;
  things: readonly ThingForWords[];
  /** For tests: where the card is kept. */
  store?: CardStore;
}) {
  const enabled = useOption("wordLearning");
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<{ text: string; alert: boolean } | null>(null);
  const request = useRef<AbortController | null>(null);

  if (!enabled) {
    return (
      <p className="text-meta text-ink-2" data-testid="training-off">
        Vill du träna på sakerna på kortet? Slå på Språkträning under{" "}
        <Link href="/installningar/tillval" className="font-semibold underline">
          Inställningar, Tillval
        </Link>
        .
      </p>
    );
  }

  async function run() {
    if (phase === "working") return;
    const { names, left } = wordsFromThings(things);
    if (names.length === 0) return setMessage({ text: "Inga av sakerna på kortet har en ruta på bilden, så det går inte att göra glosor av dem.", alert: true });
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setPhase("working");
    setMessage(null);
    try {
      const photo = await fetch(photoUrl, { signal: controller.signal });
      if (!photo.ok) throw new Error("photo");
      const blob = await photo.blob();
      const answer = await postAi<{ items: { swedish: string; words: Record<WordLanguage, string> }[] }>("/api/words/translate", { names: names.map((entry) => entry.name) }, controller.signal);
      if (request.current !== controller) return;
      if (!answer.ok && answer.error === undefined) return setPhase("idle");
      if (!answer.ok) {
        setPhase("idle");
        return setMessage({ text: answer.error.message, alert: true });
      }
      const at = new Date().toISOString();
      const card = cardFromThings({ thingCardId: cardId, title, at, names, translated: answer.data.items });
      if (card.words.length === 0) {
        setPhase("idle");
        return setMessage({ text: "Översättningen gav inget att göra glosor av. Försök igen.", alert: true });
      }
      const small = await downscaleImage(blob, { maxSide: 1280, quality: 0.72 });
      const store = given ?? (await openCardStore());
      await store.save(card, small.ok ? small.data : blob);
      setPhase("done");
      const notMade = names.length + left - card.words.length;
      setMessage({
        text: `Klart: ${card.words.length} glosor${store.persistent ? "" : " (den här webbläsaren sparar inte mellan besök)"}.${notMade > 0 ? ` ${notMade} saker utan ruta eller svar togs inte med.` : ""}`,
        alert: false,
      });
    } catch {
      if (request.current !== controller || controller.signal.aborted) return;
      setPhase("idle");
      setMessage({ text: "Det gick inte att göra glosor av kortet. Försök igen.", alert: true });
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  return (
    <div className="flex flex-col gap-2" data-testid="use-in-training">
      <Button fullWidth variant="secondary" onClick={() => void run()} disabled={phase === "working"} data-testid="card-menu-training">
        {phase === "working" ? (
          <span role="status">
            <AiWorking size="sm" label="Gör glosor …" />
          </span>
        ) : (
          <span className="flex flex-col items-center leading-tight">
            {phase === "done" ? "Uppdatera i Språkträning" : "Använd i Språkträning"}
            <span className="text-meta font-normal text-ink-2">Orden översätts, bilden läses inte om</span>
          </span>
        )}
      </Button>
      {message ? <Notice role={message.alert ? "alert" : "status"}>{message.text}</Notice> : null}
      {phase === "done" ? (
        <Link href="/sprak" className="inline-flex min-h-tap items-center justify-center font-semibold text-accent underline" data-testid="training-open">
          Öppna Språkträning
        </Link>
      ) : null}
    </div>
  );
}
