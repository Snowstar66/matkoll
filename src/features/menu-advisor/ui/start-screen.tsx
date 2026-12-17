import type { ReactNode } from "react";
import { Chip } from "@/components/chip";
import { CameraIcon } from "@/components/icons";
import type { Person } from "../domain/profile";
import { CompanyRows } from "./company-rows";
import { BigButton, Headline, StickyFooter, TextLink, TopBack } from "./journey-parts";

/**
 * Steps 1 and 2, "Tolka menyn": the back link to Matsedel, the title and one sentence, who eats (the rows straight on
 * the page), and at the bottom one button, Fota menyn (the camera on a phone), with "Välj från album" under it on a
 * phone. A photo only becomes the menu's first page; nothing is read until "Läs menyn". Errors are not shown here:
 * they have screens of their own.
 */
export function StartScreen({
  people,
  chosenIds,
  onToggle,
  tonightCount,
  onPhoto,
  onAlbum,
  onTonight,
  slot,
  saved,
}: {
  people: readonly Person[];
  chosenIds: ReadonlySet<string>;
  onToggle: (personId: string) => void;
  tonightCount: number;
  onPhoto: () => void;
  /** "Välj från album": one or several photos from the library (a phone only; on a computer Fota menyn is the file window). */
  onAlbum?: () => void;
  onTonight: () => void;
  /** A quiet link the route layer puts under the button ("Inte på plats än? Sök restauranger"); features do not import each other (AD-1). */
  slot?: ReactNode;
  /** The menu kept from last time ("Senaste menyn"): open it again, or clear it. */
  saved?: { title: string; when: string; onOpen: () => void; onClear: () => void } | null;
}) {
  return (
    <div className="flex min-h-[calc(100dvh-var(--tab-bar-height)-1rem)] flex-1 flex-col gap-4 desktop:min-h-[calc(100dvh-4rem)]" data-testid="menu-start">
      <TopBack href="/matsedel">Matsedel</TopBack>
      <Headline sub="Fota menyn, så förklarar jag rätterna och föreslår något åt var och en.">Tolka menyn</Headline>
      <CompanyRows people={people} chosenIds={chosenIds} onToggle={onToggle} />
      {saved ? (
        <div className="flex items-center gap-2 rounded-lg bg-surface py-2 pr-2 pl-4" data-testid="menu-saved">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-meta text-ink-2">Senaste menyn · {saved.when}</span>
            <span className="truncate text-row-title text-ink">{saved.title}</span>
          </span>
          <TextLink data-testid="menu-saved-open" className="font-semibold text-sky-ink" onClick={saved.onOpen}>
            Öppna
          </TextLink>
          <TextLink data-testid="menu-saved-clear" onClick={saved.onClear}>
            Rensa
          </TextLink>
        </div>
      ) : null}
      {tonightCount > 0 ? (
        <Chip selected={false} onClick={onTonight} count={tonightCount} className="self-start">
          Ikväll
        </Chip>
      ) : null}
      <StickyFooter>
        <BigButton data-testid="menu-photo" onClick={onPhoto}>
          <CameraIcon size={22} />
          Fota menyn
        </BigButton>
        {onAlbum ? (
          <TextLink data-testid="menu-album" onClick={onAlbum}>
            Välj från album
          </TextLink>
        ) : null}
        {slot}
      </StickyFooter>
    </div>
  );
}
