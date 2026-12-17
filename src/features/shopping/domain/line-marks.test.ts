import { describe, expect, it } from "vitest";
import { addedAtText, lineDetailByText, lineMarksOf, markDetailText, markLabel, shownMark } from "./line-marks";

const others = new Map([["m", { name: "Martina", tone: "sky" as const }]]);
const now = new Date("2026-11-04T18:00:00Z");

describe("line marks (Story 21.3)", () => {
  const marks = lineMarksOf(
    [
      { key: "r:mjolk", by: "m", at: "2026-11-04T16:42:00Z" },
      { key: "r:smor", by: "me", at: "2026-11-04T16:43:00Z" },
      { key: "c:citron", by: "me", at: "2026-11-04T16:44:00Z" },
    ],
    [{ key: "c:citron", by: "m", at: "2026-11-04T13:12:00Z" }],
    others,
  );

  it("marks only what someone else did", () => {
    expect(Object.keys(marks).sort()).toEqual(["c:citron", "r:mjolk"]);
    expect(shownMark({ key: "r:smor", checked: true }, marks)).toBeNull();
  });

  it("shows the check while the line is checked, and otherwise who added it", () => {
    const checked = shownMark({ key: "r:mjolk", checked: true }, marks)!;
    expect(markLabel(checked)).toBe("bockad av Martina");
    expect(markDetailText(checked, now)).toBe("Martina bockade av · 17:42");
    // Unchecked here: Martina's check is gone.
    expect(shownMark({ key: "r:mjolk", checked: false }, marks)).toBeNull();
    // I checked Martina's own item: it still says she added it.
    const added = shownMark({ key: "c:citron", checked: true }, marks)!;
    expect(markLabel(added)).toBe("tillagd av Martina");
    expect(markDetailText(added, now)).toBe("Martina lade till · 14:12");
  });
});

describe("when a line was added (Listpostdetalj)", () => {
  it("says today with the time, and an earlier day with its date", () => {
    expect(addedAtText("2026-11-04T16:42:00Z", now)).toBe("Tillagd i dag 17:42");
    expect(addedAtText("2026-11-01T16:42:00Z", now)).toBe("Tillagd 1 nov");
  });

  it("joins someone's check with when the line was added, but never says it twice", () => {
    const checked = { kind: "checked" as const, mark: { name: "Martina", tone: "sky" as const, at: "2026-11-04T16:42:00Z" } };
    const added = { kind: "added" as const, mark: { name: "Martina", tone: "sky" as const, at: "2026-11-04T13:12:00Z" } };
    expect(lineDetailByText(checked, "2026-11-01T10:00:00Z", now)).toBe("Martina bockade av · 17:42 · Tillagd 1 nov");
    expect(lineDetailByText(added, "2026-11-04T13:12:00Z", now)).toBe("Martina lade till · 14:12");
    expect(lineDetailByText(null, "2026-11-01T10:00:00Z", now)).toBe("Tillagd 1 nov");
    expect(lineDetailByText(null, undefined, now)).toBeUndefined();
  });
});
