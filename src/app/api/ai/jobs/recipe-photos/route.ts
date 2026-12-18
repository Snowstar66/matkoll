import { z } from "zod";
import { requireUserForRoute } from "@/features/auth/server";
import { fail } from "@/lib/errors";
import { maxPlacePhotoSide, maxRecipeBodyBytes, maxRecipePages } from "@/lib/images";
import { isCrossSite, mediaTypeOf, readImagesForm, respond } from "../../route-support";
import { startImportJob } from "../start-import";

// Importera recept from several photos (the pages of one recipe): multipart/form-data with one to maxRecipePages
// photos, each in a field `image`, in page order, and the field `clientKey`. They are read together in ONE AI call
// that gives one recipe (the model leaves out what overlaps and what is not the recipe), as a job like the one photo's
// (/api/ai/jobs/photo, kind import). The photos are only in this request's memory, never stored or logged.

export const maxDuration = 300;

const fieldsSchema = z.object({ clientKey: z.uuid() });

export async function POST(request: Request): Promise<Response> {
  const requestStartedAt = Date.now();
  if (isCrossSite(request)) return respond(fail("unauthorized"), 403);

  const auth = await requireUserForRoute();
  if (auth.response) return auth.response;

  if (mediaTypeOf(request) !== "multipart/form-data") return respond(fail("validation"), 415);
  const form = await readImagesForm(request, ["clientKey"], { maxSide: maxPlacePhotoSide, maxBodyBytes: maxRecipeBodyBytes, maxImages: maxRecipePages });
  if (!form.ok) return form.response;
  const fields = fieldsSchema.safeParse(form.fields);
  if (!fields.success) return respond(fail("validation"));
  const [first] = form.images;
  if (!first) return respond(fail("validation"));
  return startImportJob({ kind: "photo", image: first, images: form.images }, fields.data.clientKey, requestStartedAt);
}
