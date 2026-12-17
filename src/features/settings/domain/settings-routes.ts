// The pages under Inställningar (Story 14.7): one per row on the start page.
// Client-safe, so the start page, the redirects for the old anchors and the
// tests all read the same list.

export const settingsPages = [
  "konto",
  // Story 21.2b: who is in the household, and the invitations.
  "medlemmar",
  "boenden",
  "butiker",
  // Basvaror (Pontus 2026-11-02): what the household always has at home.
  "basvaror",
  "receptsajter",
  "ai",
  "installera",
  // Färgtema: the colour theme, chosen per device.
  "utseende",
  // Tillval: switches for the quiet extras, per device.
  "tillval",
  // Story 23.2: the number on the app's icon, opt-in per device.
  "appikon",
  // Story 23.3: push notifications and what to be told about.
  "notiser",
  // Spara recept från Safari and Siri on one page (replaces spara-i-matkoll and siri).
  "telefon",
  // What is new in the app, newest first.
  "nyheter",
  "om",
  // Avancerat: Receptsajter, and for those who see the AI row the AI choice, the web search and Visa sidtider.
  "avancerat",
  // Story 20.3: the owner's inbox; its row shows only for the owner.
  "inkorg",
  // Story 21.1: the owner invites an address; its row shows only for the owner.
  "inbjudningar",
  // Tak för AI-kostnad: the daily cap per household and each household's cost; its row shows only for the owner.
  "ai-kostnad",
  // Startrecept: the owner's pack of starter recipes; its row shows only for the owner.
  "startrecept",
  // Glosor (Tillval): photograph a room and see the things named in another language; its row shows only while the Tillval is on.
  "glosor",
] as const;

export type SettingsPage = (typeof settingsPages)[number];

export const settingsHref = "/installningar";

/** The address of a page under Inställningar. */
export function settingsPageHref(page: SettingsPage): string {
  return `${settingsHref}/${page}`;
}

// The old one-page Inställningar had these anchors (Stories 1.13, 11.6, 17.5);
// a link or a bookmark with one of them goes to the page that now holds it.
const anchorPages: Record<string, SettingsPage> = {
  "spara-i-matkoll": "telefon",
  "godkanda-receptsajter": "receptsajter",
  ai: "ai",
  butik: "butiker",
  butiker: "butiker",
};

/** The page an old `#anchor` of Inställningar now lives on, or null for an unknown one. */
export function pageForAnchor(hash: string): SettingsPage | null {
  const key = hash.replace(/^#/, "");
  return anchorPages[key] ?? null;
}
