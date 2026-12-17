import { inviteCodeAlphabet, normalizeInviteCode } from "@/features/household";

// The app invitation (Story 21.1): the owner invites an address, and gets a code of
// 8 characters (the household codes' alphabet, shown 4+4) and a link to share. The
// database makes the code and keeps only its hash.

export const appInviteCodeLength = 8;

/** Where an app invitation leads (the code as `kod`). */
export const appJoinRoute = "/inbjudan";

/** Whether `raw` can be an app invitation code at all: 8 characters of the alphabet once normalised. */
export function isAppInviteCodeShape(raw: string): boolean {
  const code = normalizeInviteCode(raw);
  return code.length === appInviteCodeLength && [...code].every((char) => inviteCodeAlphabet.includes(char));
}

/** "K7Q4MP2X" → "K7Q4 MP2X". */
export function formatAppInviteCode(code: string): string {
  const clean = normalizeInviteCode(code);
  return `${clean.slice(0, 4)} ${clean.slice(4)}`.trim();
}

/** The address of the join page for `code` on `siteUrl`. */
export function appInviteLink(siteUrl: string, code: string): string {
  const url = new URL(appJoinRoute, siteUrl);
  url.searchParams.set("kod", normalizeInviteCode(code));
  return url.toString();
}

/** The text the share sheet sends. */
export function appInviteShareText({ inviter, link, code, app }: { inviter: string; link: string; code: string; app: string }): string {
  return `${inviter} bjuder in dig till ${app}: ${link} (kod ${normalizeInviteCode(code)}). Använd samma e-postadress som inbjudan skickades till.`;
}

/** A plausible address, as the input is checked before it is sent (the database checks again). */
export function isPlausibleEmail(raw: string): boolean {
  const email = raw.trim();
  return email.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email);
}

export type AppInvite = {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
  /** The person has made (or used) an account with the invitation. */
  accepted: boolean;
  /** How much the person uses the app (numbers and times only, never content); null while there is no account. */
  usage: AppInviteUsage | null;
};

export type AppInviteUsage = {
  /** The latest sign of use; null when nothing at all is known. */
  lastActiveAt: string | null;
  /** Days of the last 30 on which the person added something. */
  activeDays30: number;
  pantryItems: number;
  recipes: number;
  mealPlans: number;
  shoppingItems: number;
  things: number;
  aiCalls30: number;
};

/** "Senast aktiv i dag", "igår", "för 5 dagar sedan", "för 3 veckor sedan" (Swedish calendar days). */
export function lastActiveText(lastActiveAt: string | null, now: Date): string {
  if (!lastActiveAt) return "Inte använt än";
  const day = (date: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short" }).format(date);
  const midnight = (date: Date) => Date.parse(`${day(date)}T00:00:00Z`);
  const days = Math.round((midnight(now) - midnight(new Date(lastActiveAt))) / 86_400_000);
  if (days <= 0) return "Senast aktiv i dag";
  if (days === 1) return "Senast aktiv igår";
  if (days < 14) return `Senast aktiv för ${days} dagar sedan`;
  if (days < 60) return `Senast aktiv för ${Math.floor(days / 7)} veckor sedan`;
  return `Senast aktiv för ${Math.floor(days / 30)} månader sedan`;
}

/** "Aktiv 6 av 30 dagar" (how much the person uses the app). */
export function activeDaysText(usage: Pick<AppInviteUsage, "activeDays30">): string {
  return `Aktiv ${usage.activeDays30} av 30 dagar`;
}

/** "12 matvaror · 3 recept · 2 veckoplaner · 8 egna listposter · 5 prylar · 14 AI-anrop (30 dagar)": only what exists. */
export function dataAmountText(usage: AppInviteUsage): string {
  const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
  const parts = [
    usage.pantryItems > 0 ? plural(usage.pantryItems, "matvara", "matvaror") : null,
    usage.recipes > 0 ? plural(usage.recipes, "recept", "recept") : null,
    usage.mealPlans > 0 ? plural(usage.mealPlans, "veckoplan", "veckoplaner") : null,
    usage.shoppingItems > 0 ? plural(usage.shoppingItems, "egen listpost", "egna listposter") : null,
    usage.things > 0 ? plural(usage.things, "pryl", "prylar") : null,
    usage.aiCalls30 > 0 ? `${plural(usage.aiCalls30, "AI-anrop", "AI-anrop")} (30 dagar)` : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(" · ") : "Ingen data än";
}

/** The state of an invitation as a row says it. */
export function appInviteStatusText(invite: AppInvite, now: Date, validUntil: (expiresAt: string) => string): string {
  if (invite.accepted) return "Har konto";
  return new Date(invite.expiresAt) > now ? `Väntar på konto · gäller till ${validUntil(invite.expiresAt)}` : "Koden har gått ut";
}
