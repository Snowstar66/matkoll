import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { TextSettings } from "./text-settings";

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-icons");
  document.documentElement.removeAttribute("data-text");
  document.documentElement.removeAttribute("data-bold");
});

describe("Textstorlek and Fetare text", () => {
  it("starts on Standard with no attribute, applies a choice, remembers it, and Standard removes it", async () => {
    const user = userEvent.setup();
    render(<TextSettings />);
    expect(screen.getByRole("radio", { name: "Standard" })).toBeChecked();
    expect(document.documentElement.hasAttribute("data-text")).toBe(false);
    // Fetare text is on from the start.
    expect(screen.getByRole("switch", { name: /Fetare text/ })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "Större" }));
    expect(document.documentElement.getAttribute("data-text")).toBe("xl");
    expect(localStorage.getItem("livskoll-text")).toBe("xl");
    await user.click(screen.getByRole("switch", { name: /Fetare text/ }));
    expect(document.documentElement.hasAttribute("data-bold")).toBe(false);
    expect(localStorage.getItem("livskoll-bold")).toBe("0");
    await user.click(screen.getByRole("radio", { name: "Standard" }));
    expect(document.documentElement.hasAttribute("data-text")).toBe(false);
    expect(localStorage.getItem("livskoll-text")).toBeNull();
    await user.click(screen.getByRole("switch", { name: /Fetare text/ }));
    expect(document.documentElement.hasAttribute("data-bold")).toBe(true);
  });

  it("has Färgglada ikoner off from the start, and the switch sets data-icons and remembers it", async () => {
    const user = userEvent.setup();
    render(<TextSettings />);
    const toggle = screen.getByRole("switch", { name: /Färgglada ikoner/ });
    expect(toggle).not.toBeChecked();
    await user.click(toggle);
    expect(document.documentElement.getAttribute("data-icons")).toBe("color");
    expect(localStorage.getItem("livskoll-icons")).toBe("1");
    await user.click(screen.getByRole("switch", { name: /Färgglada ikoner/ }));
    expect(document.documentElement.hasAttribute("data-icons")).toBe(false);
    expect(localStorage.getItem("livskoll-icons")).toBeNull();
  });
});
