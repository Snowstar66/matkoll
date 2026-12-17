import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { saveOption } from "@/lib/options";
import { AccountProvider } from "./account";
import { PageHeader } from "./page-header";

const account = Promise.resolve({ name: "Pontus", email: "pontus@matkoll.local", initial: "P" });
const signOut = { sheet: <button type="button">Logga ut</button>, menu: null };

afterEach(() => localStorage.clear());

describe("the P button (Story 19.2)", () => {
  it("is in the header of a tab, after the tab's own button, and opens the sheet with the account and three choices", async () => {
    const user = userEvent.setup();
    await act(async () => {
      render(
        <AccountProvider account={account} signOut={signOut}>
          <PageHeader title="Recept" tab="/recept" action={<button type="button">Importera recept</button>} />
        </AccountProvider>,
      );
    });
    const button = await screen.findByRole("button", { name: "Konto" });
    expect(button).toHaveTextContent("P");
    expect(screen.getByRole("button", { name: "Importera recept" }).compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await user.click(button);
    const sheet = await screen.findByRole("dialog", { name: /Pontus.*pontus@matkoll.local/ });
    expect(screen.getByRole("link", { name: "Inställningar" })).toHaveAttribute("href", "/installningar");
    expect(screen.getByRole("link", { name: "Bjud in någon" })).toHaveAttribute("href", "/installningar/medlemmar");
    expect(screen.getByRole("link", { name: "Hjälp för Recept" })).toHaveAttribute("href", "/hjalp#recept");
    expect(sheet).toContainElement(screen.getByRole("button", { name: "Logga ut" }));
  });

  it("has Språkträning under Inställningar only while the Tillval is on", async () => {
    const user = userEvent.setup();
    const open = async () => {
      await act(async () => {
        render(
          <AccountProvider account={account} signOut={signOut}>
            <PageHeader title="Recept" tab="/recept" />
          </AccountProvider>,
        );
      });
      await user.click(await screen.findByRole("button", { name: "Konto" }));
      await screen.findByRole("dialog");
    };
    await open();
    expect(screen.queryByRole("link", { name: "Språkträning" })).not.toBeInTheDocument();
    cleanup();
    saveOption("wordLearning", true);
    await open();
    const links = screen.getAllByRole("link").map((link) => link.textContent);
    expect(links.indexOf("Språkträning")).toBe(links.indexOf("Inställningar") + 1);
    expect(screen.getByRole("link", { name: "Språkträning" })).toHaveAttribute("href", "/sprak");
  });

  it("is not in a header without a tab, nor without an account", () => {
    render(
      <AccountProvider account={account} signOut={signOut}>
        <PageHeader title="Inställningar" backHref="/recept" />
      </AccountProvider>,
    );
    expect(screen.queryByRole("button", { name: "Konto" })).not.toBeInTheDocument();
  });

  it("has no button without an account provider", () => {
    render(<PageHeader title="Recept" tab="/recept" />);
    expect(screen.queryByRole("button", { name: "Konto" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Recept" })).toBeInTheDocument();
  });
});
