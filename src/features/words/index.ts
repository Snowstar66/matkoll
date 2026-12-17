// Client-safe entry (AD-1): the words feature's domain.
export {
  allRows,
  cardFrom,
  defaultTitle,
  filterRows,
  groupByCard,
  type CardWord,
  type HideMode,
  type WordCard,
  type WordRow,
} from "./domain/cards";
export { answer, currentCard, isFinished, progress, startDeck, summaryText, type Deck } from "./domain/practice";
export {
  defaultLanguage,
  inPhotoOrder,
  isWordLanguage,
  labelSpot,
  languageLabels,
  wordLanguages,
  type ShownWord,
  type WordBox,
  type WordLanguage,
} from "./domain/words";
