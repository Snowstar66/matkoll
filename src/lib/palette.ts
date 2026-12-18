// Färgtema (Inställningar → Utseende): which colour theme this device uses. Kept in
// localStorage (wrapped, since storage can be blocked) and applied as `data-palette`
// (and `--hue` for "Egen") on <html>; the colours themselves live in globals.css.
// Green is the default and sets nothing on <html>. paletteBootScript() runs before the
// first paint so a chosen theme never flashes green. No colour values here (AD-17).

export const palettes = [
  { id: "gron", label: "Grön" },
  { id: "bla", label: "Blå" },
  { id: "lavendel", label: "Lavendel" },
  { id: "persika", label: "Persika" },
  { id: "sand", label: "Sand" },
  { id: "rosa", label: "Rosa" },
  { id: "custom", label: "Egen" },
] as const;

export type PaletteId = (typeof palettes)[number]["id"];

export const defaultPalette: PaletteId = "gron";
export const defaultHue = 150;
export const paletteStorageKey = "livskoll-palette";
export const hueStorageKey = "livskoll-hue";

export type PaletteChoice = { palette: PaletteId; hue: number };

// Egen has two more dimensions than the hue, for pastel colours: Färgstyrka (how saturated the accent is, in per cent of
// the usual) and Färg i ytorna (how much colour the soft surfaces get, in per cent of the usual). Both leave the lightness
// alone, so the contrast against the text holds. Kept apart from the choice so a preset is not affected.
export const defaultStrength = 100;
export const defaultSoft = 100;
export const strengthRange = { min: 40, max: 150 } as const;
export const softRange = { min: 0, max: 300 } as const;
export const strengthStorageKey = "livskoll-strength";
export const softStorageKey = "livskoll-soft";

export type PaletteTuning = { strength: number; soft: number };
export const defaultTuning: PaletteTuning = { strength: defaultStrength, soft: defaultSoft };

/** A whole number in the range; anything else is `fallback`. */
export function clampTo(value: unknown, range: { min: number; max: number }, fallback: number): number {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number)) return fallback;
  return Math.min(range.max, Math.max(range.min, Math.round(number)));
}

/** The device's tuning of Egen; the usual strength and softness when nothing (valid) is stored. */
export function readTuning(): PaletteTuning {
  try {
    const store = storage();
    return {
      strength: clampTo(store?.getItem(strengthStorageKey), strengthRange, defaultStrength),
      soft: clampTo(store?.getItem(softStorageKey), softRange, defaultSoft),
    };
  } catch {
    return defaultTuning;
  }
}

/** Puts the tuning on <html> as --chroma and --soft (factors, 1 = the usual); only Egen's colours read them. */
export function applyTuning(tuning: PaletteTuning, root: HTMLElement = document.documentElement): void {
  root.style.setProperty("--chroma", String(tuning.strength / 100));
  root.style.setProperty("--soft", String(tuning.soft / 100));
}

/** Remembers the tuning on this device and applies it at once. Never throws. */
export function saveTuning(tuning: PaletteTuning): void {
  try {
    const store = storage();
    if (store) {
      store.setItem(strengthStorageKey, String(tuning.strength));
      store.setItem(softStorageKey, String(tuning.soft));
    }
  } catch {
    // Storage blocked: the choice holds until the page is closed.
  }
  applyTuning(tuning);
}

export function isPaletteId(value: unknown): value is PaletteId {
  return palettes.some((palette) => palette.id === value);
}

/** A hue as a whole number 0–360; anything else is the default hue. */
export function clampHue(value: unknown): number {
  const number = typeof value === "string" ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number)) return defaultHue;
  return Math.min(360, Math.max(0, Math.round(number)));
}

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** The device's choice; green when nothing (valid) is stored or storage is blocked. */
export function readPalette(): PaletteChoice {
  try {
    const store = storage();
    const id = store?.getItem(paletteStorageKey);
    return { palette: isPaletteId(id) ? id : defaultPalette, hue: clampHue(store?.getItem(hueStorageKey)) };
  } catch {
    return { palette: defaultPalette, hue: defaultHue };
  }
}

/** Puts the choice on <html>: green clears both, so the default needs no attribute. */
export function applyPalette(choice: PaletteChoice, root: HTMLElement = document.documentElement): void {
  if (choice.palette === defaultPalette) {
    root.removeAttribute("data-palette");
    root.style.removeProperty("--hue");
    return;
  }
  root.setAttribute("data-palette", choice.palette);
  if (choice.palette === "custom") root.style.setProperty("--hue", String(clampHue(choice.hue)));
  else root.style.removeProperty("--hue");
}

/** Remembers the choice on this device and applies it at once. Never throws. */
export function savePalette(choice: PaletteChoice): void {
  try {
    const store = storage();
    if (store) {
      if (choice.palette === defaultPalette) store.removeItem(paletteStorageKey);
      else store.setItem(paletteStorageKey, choice.palette);
      store.setItem(hueStorageKey, String(clampHue(choice.hue)));
    }
  } catch {
    // Storage blocked: the choice holds until the page is closed.
  }
  applyPalette(choice);
}

/** Back to green and the default hue; forgets what was stored. */
export function resetPalette(): void {
  try {
    const store = storage();
    store?.removeItem(paletteStorageKey);
    store?.removeItem(hueStorageKey);
  } catch {
    // Nothing stored that can be removed.
  }
  applyPalette({ palette: defaultPalette, hue: defaultHue });
  try {
    storage()?.removeItem(strengthStorageKey);
    storage()?.removeItem(softStorageKey);
  } catch {
    // Nothing stored that can be removed.
  }
  document.documentElement.style.removeProperty("--chroma");
  document.documentElement.style.removeProperty("--soft");
}

/**
 * The inline script for <head>: the same reading as readPalette/applyPalette, as plain
 * text, static (no request data), so prerender is unaffected.
 */
export function paletteBootScript(): string {
  const ids = JSON.stringify(palettes.filter((palette) => palette.id !== defaultPalette).map((palette) => palette.id));
  return (
    `try{var s=localStorage,p=s.getItem(${JSON.stringify(paletteStorageKey)}),r=document.documentElement;` +
    `if(${ids}.indexOf(p)>-1){r.setAttribute("data-palette",p);` +
    `if(p==="custom"){var v=s.getItem(${JSON.stringify(hueStorageKey)}),h=v===null?NaN:Math.round(Number(v));` +
    `if(!isFinite(h))h=${defaultHue};r.style.setProperty("--hue",String(Math.min(360,Math.max(0,h))));` +
    `var cs=s.getItem(${JSON.stringify(strengthStorageKey)}),os=s.getItem(${JSON.stringify(softStorageKey)});` +
    `if(cs!==null&&isFinite(Number(cs)))r.style.setProperty("--chroma",String(Math.min(${strengthRange.max},Math.max(${strengthRange.min},Math.round(Number(cs))))/100));` +
    `if(os!==null&&isFinite(Number(os)))r.style.setProperty("--soft",String(Math.min(${softRange.max},Math.max(${softRange.min},Math.round(Number(os))))/100))}}}catch(e){}`
  );
}
