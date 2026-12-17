import type { Metadata } from "next";
import { PageHeader } from "@/components/app-shell/page-header";
import { WordsScreen } from "@/features/words/ui/words-screen";

export const metadata: Metadata = { title: "Språkträning" };

// Språkträning (Tillval, off by default): glosor, fraser and Öva in English, Spanish, German and French. Opened from the
// account's menu, under Inställningar (the side menu on a desktop, the P button's sheet on a phone), which shows the row
// only while the Tillval is on. A photo is read by POST /api/words/read and new words and phrases are fetched with
// POST /api/words/more; the cards, the chosen language and what was fetched are kept on this phone.
export default function LanguagePage() {
  return (
    <>
      <PageHeader title="Språkträning" backHref="/recept" backInHistory />
      <WordsScreen />
    </>
  );
}
