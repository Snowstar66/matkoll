import { downscaleImage } from "@/lib/downscale-image";
import { fail, ok, type Result } from "@/lib/errors";
import { maxPlacePhotoSide, recipePhotosBudgetBytes } from "@/lib/images";

// The pages of one recipe go in one request, which Vercel refuses over 4.5 MB: the pages are made small one by one
// (downscaleImage), and when together they weigh more than the budget, each page heavier than its share is made
// smaller again. Fails (`image_too_large`) only when a page cannot be made small enough; nothing is sent then.

/** The longest sides a page is tried at when the pages together are too heavy, largest first. */
const fitSides = [maxPlacePhotoSide, 1792, 1600] as const;

export async function fitRecipePhotos(photos: readonly Blob[], budget: number = recipePhotosBudgetBytes): Promise<Result<Blob[]>> {
  const total = photos.reduce((sum, photo) => sum + photo.size, 0);
  if (total <= budget) return ok([...photos]);
  const share = Math.floor(budget / Math.max(1, photos.length));
  const fitted: Blob[] = [];
  for (const photo of photos) {
    if (photo.size <= share) {
      fitted.push(photo);
      continue;
    }
    let smaller: Blob | null = null;
    for (const maxSide of fitSides) {
      const made = await downscaleImage(photo, { maxSide, quality: 0.75, maxBytes: share });
      if (made.ok) {
        smaller = made.data;
        break;
      }
      if (made.error.code !== "image_too_large") return made;
    }
    if (!smaller) return fail("image_too_large");
    fitted.push(smaller);
  }
  return ok(fitted);
}
