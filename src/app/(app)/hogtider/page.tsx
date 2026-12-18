import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/app-shell/page-header";
import { Notice } from "@/components/notice";
import { Skeleton } from "@/components/skeleton";
import { requireUserOrRedirect } from "@/features/auth/server";
import { getIngredientSummaries } from "@/features/catalog/server";
import { isTrustworthy, namedLines, recipeNutrition, roundedKcal } from "@/features/nutrition";
import { getIngredientNutritionWithNames } from "@/features/nutrition/server";
import { getOccasions, OccasionsDataError } from "@/features/occasions/server";
import { OccasionsScreen } from "@/features/occasions/ui/occasions-screen";
import { listRecipeRows, RecipeDataError } from "@/features/recipes/server";
import { dishKind } from "@/lib/dish-kind";

export const metadata: Metadata = { title: "Högtider" };

// Högtider (Tillval, off by default): a feast such as Julbordet planned apart from the weeks, with the household's own
// recipes. The plans are kept on this device; the recipes and the names of their ingredients are read here, on the
// server, so the shopping list can be added up in the browser.
export default function OccasionsPage() {
  return (
    <>
      <PageHeader title="Högtider" backHref="/matsedel" backInHistory />
      <Suspense fallback={<Skeleton rows={3} />}>
        <OccasionsContent />
      </Suspense>
    </>
  );
}

async function OccasionsContent() {
  await requireUserOrRedirect("/hogtider");
  let rows;
  let initial;
  try {
    [rows, initial] = await Promise.all([listRecipeRows(), getOccasions()]);
  } catch (error) {
    if (!(error instanceof RecipeDataError) && !(error instanceof OccasionsDataError)) throw error;
    console.error("occasions_unavailable", { reason: error.detail });
    return <Notice role="alert">Högtiderna eller recepten kunde inte hämtas just nu. Försök igen om en stund.</Notice>;
  }
  const ids = [...new Set(rows.flatMap((row) => row.lines.flatMap((line) => (line.ingredientId ? [line.ingredientId] : []))))];
  const summaries = ids.length > 0 ? await getIngredientSummaries(ids).catch((): Awaited<ReturnType<typeof getIngredientSummaries>> => ({})) : {};
  const names = Object.fromEntries(Object.entries(summaries).map(([id, summary]) => [id, summary.name]));
  const sections = Object.fromEntries(Object.entries(summaries).map(([id, summary]) => [id, summary.section]));
  const recipes = rows.map((row) => ({
    id: row.id,
    title: row.title,
    imageUrl: row.imageUrl,
    dish: dishKind(row.title, row.lines.map((line) => line.originalText)),
    originalServings: row.originalServings,
    lines: row.lines.map((line) => ({ ingredientId: line.ingredientId, amount: line.amount, unit: line.unit, isVague: line.isVague, originalText: line.originalText })),
  }));
  const kcal = await readKcal(rows);
  return <OccasionsScreen recipes={recipes} names={names} sections={sections} kcal={kcal} initial={initial} />;
}

/** The kcal of a portion of each recipe (`null` when it cannot be counted reliably); `{}` when it cannot be read, and the figure is left out. */
async function readKcal(rows: Awaited<ReturnType<typeof listRecipeRows>>): Promise<Record<string, number | null>> {
  try {
    const ids = [...new Set(rows.flatMap((row) => row.lines.flatMap((line) => (line.ingredientId ? [line.ingredientId] : []))))];
    const { byId, names } = await getIngredientNutritionWithNames(ids);
    return Object.fromEntries(
      rows.map((row) => {
        const nutrition = recipeNutrition(namedLines(row.lines, names), byId, row.originalServings);
        return [row.id, isTrustworthy(nutrition.coverage) ? roundedKcal(nutrition.perServing.kcal) : null];
      }),
    );
  } catch (error) {
    console.error("occasion_kcal_unavailable", { reason: error instanceof Error ? error.name : "unknown" });
    return {};
  }
}
