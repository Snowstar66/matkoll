import { describe, expect, it } from "vitest";
import { activeDaysText, appInviteLink, appInviteShareText, appInviteStatusText, dataAmountText, formatAppInviteCode, isAppInviteCodeShape, isPlausibleEmail, lastActiveText } from "./app-invite";

describe("app invitation codes", () => {
  it("accepts 8 characters of the alphabet, with spaces, dashes and small letters", () => {
    expect(isAppInviteCodeShape("K7Q4MP2X")).toBe(true);
    expect(isAppInviteCodeShape("k7q4 mp2x")).toBe(true);
    expect(isAppInviteCodeShape("k7q4-mp2x")).toBe(true);
  });

  it("refuses other lengths and the characters that are left out", () => {
    for (const raw of ["", "K7Q4MP", "K7Q4MP2XA", "K7Q4MP0X", "K7Q4MP1X", "K7Q4MPOX"]) expect(isAppInviteCodeShape(raw), raw).toBe(false);
  });

  it("shows a code 4+4 and links to the join page", () => {
    expect(formatAppInviteCode("k7q4mp2x")).toBe("K7Q4 MP2X");
    expect(appInviteLink("https://livskoll.vercel.app", "k7q4 mp2x")).toBe("https://livskoll.vercel.app/inbjudan?kod=K7Q4MP2X");
  });

  it("writes the share text with the link and the code", () => {
    const text = appInviteShareText({ inviter: "Pontus", link: "https://x.se/inbjudan?kod=K7Q4MP2X", code: "K7Q4 MP2X", app: "Livskoll" });
    expect(text).toContain("Pontus bjuder in dig till Livskoll: https://x.se/inbjudan?kod=K7Q4MP2X (kod K7Q4MP2X)");
  });
});

describe("isPlausibleEmail", () => {
  it("accepts an address and refuses what is not one", () => {
    expect(isPlausibleEmail(" anna@example.se ")).toBe(true);
    for (const raw of ["", "anna", "anna@", "@example.se", "anna@example", "a b@example.se", "a@example.se, b@example.se"]) expect(isPlausibleEmail(raw), raw).toBe(false);
  });
});

describe("appInviteStatusText", () => {
  const invite = { id: "1", email: "a@b.se", createdAt: "2026-11-07T10:00:00Z", expiresAt: "2026-11-14T10:00:00Z", accepted: false, usage: null };
  const until = () => "14 nov";
  it("says what the invitation waits for", () => {
    expect(appInviteStatusText(invite, new Date("2026-11-08T10:00:00Z"), until)).toBe("Väntar på konto · gäller till 14 nov");
    expect(appInviteStatusText(invite, new Date("2026-11-20T10:00:00Z"), until)).toBe("Koden har gått ut");
    expect(appInviteStatusText({ ...invite, accepted: true }, new Date("2026-11-20T10:00:00Z"), until)).toBe("Har konto");
  });
});

describe("usage of an invited person", () => {
  const now = new Date("2026-12-17T10:00:00Z");
  it("says when the person was last active, in calendar days", () => {
    expect(lastActiveText(null, now)).toBe("Inte använt än");
    expect(lastActiveText("2026-12-17T07:00:00Z", now)).toBe("Senast aktiv i dag");
    expect(lastActiveText("2026-12-16T23:30:00Z", now)).toBe("Senast aktiv i dag"); // 00:30 Swedish time
    expect(lastActiveText("2026-12-16T12:00:00Z", now)).toBe("Senast aktiv igår");
    expect(lastActiveText("2026-12-12T12:00:00Z", now)).toBe("Senast aktiv för 5 dagar sedan");
    expect(lastActiveText("2026-11-26T12:00:00Z", now)).toBe("Senast aktiv för 3 veckor sedan");
    expect(lastActiveText("2026-08-01T12:00:00Z", now)).toBe("Senast aktiv för 4 månader sedan");
  });

  it("counts active days and names only the data that exists", () => {
    const usage = { lastActiveAt: null, activeDays30: 6, pantryItems: 12, recipes: 1, mealPlans: 0, shoppingItems: 8, things: 0, aiCalls30: 14 };
    expect(activeDaysText(usage)).toBe("Aktiv 6 av 30 dagar");
    expect(dataAmountText(usage)).toBe("12 matvaror · 1 recept · 8 egna listposter · 14 AI-anrop (30 dagar)");
    expect(dataAmountText({ ...usage, pantryItems: 0, recipes: 0, shoppingItems: 0, aiCalls30: 0 })).toBe("Ingen data än");
  });
});
