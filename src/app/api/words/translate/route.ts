import { requireUserForRoute } from "@/features/auth/server";
import { getAiServiceForUser } from "@/features/settings/server";
import { fail, type Result } from "@/lib/errors";
import { maxTranslateNames, type PhraseItem } from "@/server/ai";
import { isCrossSite, mediaTypeOf, readCapped, respond, unreadBody } from "../../ai/route-support";

// Språkträning: the names of the föremål on a förrådskort in all four languages, so the card can be kept as a glosa card.
// application/json `{ names: string[] }` (Swedish, one line each, at most maxTranslateNames). The answer is
// `{ items: [{ swedish, words: { en, es, de, fr } }] }` in the order asked; a name the model left out is missing. Text only,
// no photo: the card's own photo and boxes stay in the browser. Goes through getAiServiceForUser (the household's AI
// choice, the daily cap, the usage count). Nothing is stored here.

export const maxDuration = 60;

const readDeadlineMs = 50_000;
const maxBodyBytes = 32 * 1024;

const oneLine = (value: unknown): value is string => typeof value === "string" && value.trim() !== "" && value === value.trim() && !/[\r\n]/.test(value) && Array.from(value).length <= 60;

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
  const { names } = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  if (!Array.isArray(names) || names.length < 1 || names.length > maxTranslateNames || !names.every(oneLine)) return respond(fail("validation"), 400);

  let result: Result<{ items: PhraseItem[] }>;
  try {
    const ai = await getAiServiceForUser();
    result = await ai.translateWords({ names: names as string[] }, request.signal, { deadline: Date.now() + readDeadlineMs });
  } catch (error) {
    console.error("words_translate_failed", { reason: error instanceof Error ? error.name : "unknown" });
    result = fail("ai_unavailable");
  }
  return respond(result);
}
