import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { saveOption } from "@/lib/options";
import { newOccasion, type Occasion } from "../domain/occasions";
import { OccasionsEntry } from "./occasions-entry";

// The chip in Matsedel: the one feast under way by name, "Högtider (n)" for several, and nothing counted that is paused or
// in the archive.

const feast = (type: "jul" | "pask" | "midsommar", status: Occasion["status"]): Occasion => ({ ...newOccasion({ type, date: null, guests: 4 }), status });

beforeEach(() => {
  localStorage.clear();
  saveOption("occasions", true);
});

describe("OccasionsEntry", () => {
  it("says Högtider when none is under way, and the name when there is one", () => {
    const { unmount } = render(<OccasionsEntry occasions={[feast("jul", "archived"), feast("pask", "paused")]} />);
    expect(screen.getByTestId("occasions-entry")).toHaveTextContent("Högtider");
    expect(screen.getByTestId("occasions-entry")).not.toHaveTextContent("(");
    unmount();
    render(<OccasionsEntry occasions={[feast("jul", "planning"), feast("pask", "archived")]} />);
    expect(screen.getByTestId("occasions-entry")).toHaveTextContent("Julbordet");
  });

  it("counts what is under way when there are several, locked ones too", () => {
    render(<OccasionsEntry occasions={[feast("jul", "planning"), feast("midsommar", "locked"), feast("pask", "paused")]} />);
    expect(screen.getByTestId("occasions-entry")).toHaveTextContent("Högtider (2)");
  });

  it("is not there with the Tillval off", () => {
    saveOption("occasions", false);
    render(<OccasionsEntry occasions={[feast("jul", "planning")]} />);
    expect(screen.queryByTestId("occasions-entry")).not.toBeInTheDocument();
  });
});
