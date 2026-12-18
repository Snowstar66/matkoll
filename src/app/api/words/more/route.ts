import { requireUserForRoute } from "@/features/auth/server";
import { getAiServiceForUser } from "@/features/settings/server";
import { fail, type Result } from "@/lib/errors";
import { maxPhraseItems, type PhraseItem, type PhraseKind, phraseKinds } from "@/server/ai";
import { isCrossSite, mediaTypeOf, readCapped, respond, unreadBody } from "../../ai/route-support";

// Språkträning (Tillval): new common words or phrases for a tourist, in all four languages, that are not tied to a card.
// application/json `{ kind: "words" | "phrases", topic: string | null, known: string[], count?: 1–20 }`: `known` is what the person
// already has (the Swedish texts), so none comes back again. The answer is `{ items: [{ swedish, words: { en, es, de, fr } }] }`,
// possibly none. The call goes through getAiServiceForUser, so the household's AI choice applies, the daily cap is asked
// first (`ai_cap_reached`) and the usage is counted. Nothing is stored here.

export const maxDuration = 60;

/** The time the model gets; well within maxDuration. */
const readDeadlineMs = 50_000;

/** The body is a short theme and a list of short lines. */
const maxBodyBytes = 64 * 1024;

const oneLine = (value: unknown, max: number): value is string => typeof value === "string" && value.trim() !== "" && !/[\r\n]/.test(value) && Array.from(value).length <= max;

export async function POST(request: Request): Promise<Response> {
  if (isCrossSite(request)) return respond(fail("unauthorized"), 403);
  const auth = await requireUserForRoute();
  if (auth.response) return auth.response;

  if (mediaTypeOf(request) !== "application/json") return respond(fail("validation"), 415);
  const body = await readCapped(request, maxBodyBytes);
  if (!body.ok) return body.reason === "too_large" ? respond(fail("validation"), 413) : unreadBody(body.reason);
  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder().decode(body.bytes));
  } catch {
    return respond(fail("validation"), 400);
  }
  const { kind, topic, known, count } = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  if (!(typeof kind === "string" && (phraseKinds as readonly string[]).includes(kind))) return respond(fail("validation"), 400);
  if (topic !== null && topic !== undefined && !oneLine(topic, 60)) return respond(fail("validation"), 400);
  if (count !== undefined && !(typeof count === "number" && Number.isInteger(count) && count >= 1 && count <= maxPhraseItems)) return respond(fail("validation"), 400);
  if (!Array.isArray(known) || known.length > 200 || !known.every((text) => oneLine(text, 140))) return respond(fail("validation"), 400);

  let result: Result<{ items: PhraseItem[] }>;
  try {
    const ai = await getAiServiceForUser();
    result = await ai.suggestPhrases({ kind: kind as PhraseKind, count: typeof count === "number" ? count : undefined, topic: typeof topic === "string" ? topic.trim() : null, known: known as string[] }, request.signal, { deadline: Date.now() + readDeadlineMs });
  } catch (error) {
    console.error("words_more_failed", { reason: error instanceof Error ? error.name : "unknown" });
    result = fail("ai_unavailable");
  }
  return respond(result);
}
