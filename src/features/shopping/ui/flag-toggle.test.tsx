import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FlagToggle } from "./flag-toggle";

describe("FlagToggle", () => {
  it("offers to mark the line, and is pressed once it is flagged", async () => {
    const onToggle = vi.fn();
    const { rerender } = render(<FlagToggle flagged={false} onToggle={onToggle} />);
    const button = screen.getByRole("button", { name: "Markera som viktig" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    await userEvent.setup().click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(<FlagToggle flagged onToggle={onToggle} />);
    expect(screen.getByRole("button", { name: "Viktig, köp nu" })).toHaveAttribute("aria-pressed", "true");
  });

  it("does nothing while disabled", async () => {
    const onToggle = vi.fn();
    render(<FlagToggle flagged={false} onToggle={onToggle} disabled />);
    await userEvent.setup().click(screen.getByTestId("line-flag"));
    expect(onToggle).not.toHaveBeenCalled();
  });
});
