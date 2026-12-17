import type { MenuReading } from "../actions/read-menu";
import type { Choices, PersonOptions } from "../domain/options";

// The last interpreted menu, kept on this phone so that leaving Tolka menyn (another tab, a reload, a closed app) does
// not lose the dishes and the choices made. It stays until a new menu has been read or the person taps "Rensa". Only
// the reading and the choices are kept, never the photos (they stay in the tab's memory only), so "Läs noggrannare"
// is not offered for a restored menu. A copy that is not what this code wrote is ignored.

export const savedMenuStorageKey = "livskoll-menu-saved-v1";

export type SavedStage = "answer" | "choice" | "menu";

export type SavedMenu = {
  v: 1;
  savedAt: string;
  stage: SavedStage;
  reading: MenuReading;
  options: PersonOptions[];
  choices: Choices;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function isSavedMenu(value: unknown): value is SavedMenu {
  if (!isRecord(value) || value.v !== 1) return false;
  if (typeof value.savedAt !== "string" || Number.isNaN(Date.parse(value.savedAt))) return false;
  if (value.stage !== "answer" && value.stage !== "choice" && value.stage !== "menu") return false;
  if (!Array.isArray(value.options) || !isRecord(value.choices)) return false;
  const reading = value.reading;
  if (!isRecord(reading) || !isRecord(reading.menu)) return false;
  return Array.isArray(reading.menu.ratter) && reading.menu.ratter.length > 0 && Array.isArray(reading.menu.osakert);
}

/** The kept menu, or null when none is kept (or storage is blocked, or the copy is broken). */
export function readSavedMenu(): SavedMenu | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(savedMenuStorageKey) ?? "null");
    return isSavedMenu(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeSavedMenu(saved: SavedMenu) {
  try {
    localStorage.setItem(savedMenuStorageKey, JSON.stringify(saved));
  } catch {
    // Blocked or full storage: the menu is lost when the screen is left, as before.
  }
}

export function clearSavedMenu() {
  try {
    localStorage.removeItem(savedMenuStorageKey);
  } catch {
    // Nothing kept that could be cleared.
  }
}

/** "i dag 17:42" or "4 nov": when the kept menu was read, for the card on the start screen (Swedish time). */
export function savedWhenText(savedAt: string, now: Date = new Date()): string {
  const zone = "Europe/Stockholm";
  const day = (date: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short" }).format(date);
  const at = new Date(savedAt);
  if (day(at) === day(now)) return `i dag ${new Intl.DateTimeFormat("sv-SE", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(at)}`;
  return new Intl.DateTimeFormat("sv-SE", { timeZone: zone, day: "numeric", month: "short" }).format(at).replace(".", "");
}
