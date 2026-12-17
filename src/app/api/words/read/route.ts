import { requireUserForRoute } from "@/features/auth/server";
import { getAiServiceForUser } from "@/features/settings/server";
import { fail, type Result } from "@/lib/errors";
import { maxPlacePhotoSide } from "@/lib/images";
import { wordLanguages, type WordItem, type WordLanguage } from "@/server/ai";
import { isCrossSite, mediaTypeOf, readImageForm, respond } from "../../ai/route-support";

// Glosor (Tillval): a photo of a room or anything else, read by the AI port's readWords (AD-9). multipart/form-data with
// the resized photo in the field `image` (AD-15) and the text field `language` ("en", "es", "de" or "fr"). The answer is
// the things in the photo named in that language, one per kind: `{ words: [{ word, swedish, box }] }` (the box is
// `{ left, top, width, height }` as fractions of the photo, or null), possibly none. The call goes through
// getAiServiceForUser, so the household's AI choice applies, the daily cap is asked first (`ai_cap_reached`) and the usage
// is counted. The photo is only held in memory: never stored, never logged.

export const maxDuration = 90;

/** The time the model gets; well within maxDuration. */
const readDeadlineMs = 75_000;

const isLanguage = (value: string | null): value is WordLanguage => value !== null && (wordLanguages as readonly string[]).includes(value);

export async function POST(request: Request): Promise<Response> {
  if (isCrossSite(request)) return respond(fail("unauthorized"), 403);
  const auth = await requireUserForRoute();
  if (auth.response) return auth.response;

  if (mediaTypeOf(request) !== "multipart/form-data") return respond(fail("validation"), 415);
  // Small objects need pixels: the same side as a photo of a place.
  const form = await readImageForm(request, ["language"], { maxSide: maxPlacePhotoSide });
  if (!form.ok) return form.response;
  const { language } = form.fields;
  if (!isLanguage(language)) return respond(fail("validation"), 400);

  let result: Result<{ words: WordItem[] }>;
  try {
    const ai = await getAiServiceForUser();
    result = await ai.readWords({ image: form.image, language }, request.signal, { deadline: Date.now() + readDeadlineMs });
  } catch (error) {
    console.error("words_read_failed", { reason: error instanceof Error ? error.name : "unknown" });
    result = fail("ai_unavailable");
  }
  return respond(result);
}
