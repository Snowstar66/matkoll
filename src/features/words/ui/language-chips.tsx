"use client";

import { Chip, ChipRow } from "@/components/chip";
import { languageFlags, languageLabels, languageShort, type WordLanguage, wordLanguages } from "../domain/words";

/**
 * The language to show the words in: a chip per language with the country's flag and a short name (En, Sp, Ty, Fr) so
 * all four fit on a narrow phone. The full name is the chip's accessible name. Only what is shown changes; a card holds
 * the words in every language.
 */
export function LanguageChips({ language, onChange, label = "Språk" }: { language: WordLanguage; onChange: (language: WordLanguage) => void; label?: string }) {
  return (
    <ChipRow role="radiogroup" aria-label={label} data-testid="words-languages">
      {wordLanguages.map((entry) => (
        <Chip key={entry} role="radio" aria-checked={language === entry} aria-label={languageLabels[entry]} icon={languageFlags[entry]} selected={language === entry} ring onClick={() => onChange(entry)} data-testid={`words-language-${entry}`}>
          {languageShort[entry]}
        </Chip>
      ))}
    </ChipRow>
  );
}
