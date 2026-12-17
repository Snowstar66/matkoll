import type { Metadata } from "next";
import { SettingsPageHeader } from "@/features/settings/ui/settings-page-header";
import { WordsScreen } from "@/features/words/ui/words-screen";

export const metadata: Metadata = { title: "Glosor" };

// Glosor (Tillval, off by default): photograph a room or anything else and see what the things are called in English,
// Spanish, German or French, written in the photo. Opened from its row under Funktioner in Inställningar, which shows
// only while the Tillval is on. The reading is POST /api/words/read; the screen keeps the chosen language and the
// saved words on this phone.
export default function WordsPage() {
  return (
    <>
      <SettingsPageHeader title="Glosor" />
      <WordsScreen />
    </>
  );
}
