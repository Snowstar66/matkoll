import analyzeImagePrompt from "./prompts/analyze-image.md?raw";
import categorizeThingsPrompt from "./prompts/categorize-things.md?raw";
import explainDishPrompt from "./prompts/explain-dish.md?raw";
import thingSearchTermsPrompt from "./prompts/thing-search-terms.md?raw";
import askThingsPrompt from "./prompts/ask-things.md?raw";
import listThingsPrompt from "./prompts/list-things.md?raw";
import listThingsWorthPrompt from "./prompts/list-things-worth.md?raw";
import matchOffersPrompt from "./prompts/match-offers.md?raw";
import mergeThingsPrompt from "./prompts/merge-things.md?raw";
import locateThingPrompt from "./prompts/locate-thing.md?raw";
import explainWorthPrompt from "./prompts/explain-worth.md?raw";
import readWordsPrompt from "./prompts/read-words.md?raw";
import summarizeCardPrompt from "./prompts/summarize-card.md?raw";
import suggestPhrasesPrompt from "./prompts/suggest-phrases.md?raw";
import translateWordsPrompt from "./prompts/translate-words.md?raw";
import parseRecipePrompt from "./prompts/parse-recipe.md?raw";
import suggestDishesPrompt from "./prompts/suggest-dishes.md?raw";
import suggestDishesNowPrompt from "./prompts/suggest-dishes-now.md?raw";
import suggestDishesFriendPrompt from "./prompts/suggest-dishes-friend.md?raw";
import readShoppingListPrompt from "./prompts/read-shopping-list.md?raw";
import readMenuPrompt from "./prompts/read-menu.md?raw";
import readMenuTextPrompt from "./prompts/read-menu-text.md?raw";
import planWeekPrompt from "./prompts/plan-week.md?raw";
import findRestaurantsWebPrompt from "./prompts/find-restaurants-web.md?raw";
import nowIdeasPrompt from "./prompts/now-ideas.md?raw";

// System prompts for the AI port, kept as files in prompts/ (AD-9). They are
// imported as strings, so they are part of the server bundle after `next build`
// instead of being read from disk at runtime.
export const prompts = {
  parseRecipe: parseRecipePrompt,
  suggestDishes: suggestDishesPrompt,
  suggestDishesNow: suggestDishesNowPrompt,
  suggestDishesFriend: suggestDishesFriendPrompt,
  nowIdeas: nowIdeasPrompt,
  analyzeImage: analyzeImagePrompt,
  locateThing: locateThingPrompt,
  explainWorth: explainWorthPrompt,
  readWords: readWordsPrompt,
  summarizeCard: summarizeCardPrompt,
  suggestPhrases: suggestPhrasesPrompt,
  translateWords: translateWordsPrompt,
  listThings: listThingsPrompt,
  listThingsWorth: listThingsWorthPrompt,
  askThings: askThingsPrompt,
  mergeThings: mergeThingsPrompt,
  matchOffers: matchOffersPrompt,
  categorizeThings: categorizeThingsPrompt,
  explainDish: explainDishPrompt,
  thingSearchTerms: thingSearchTermsPrompt,
  readShoppingList: readShoppingListPrompt,
  readMenu: readMenuPrompt,
  readMenuText: readMenuTextPrompt,
  planWeek: planWeekPrompt,
  findRestaurantsWeb: findRestaurantsWebPrompt,
} as const;
