import { Button } from "@/components/button";
import { StarIcon } from "@/components/icons";
import { flagLabel } from "../domain/flag";

/**
 * "Viktig" in a line's detail: flags the line for the whole household ("köp det här nu"), and the list can show only
 * the flagged lines (the chip Viktigast). Pressed while flagged; a second tap takes the flag off.
 */
export function FlagToggle({ flagged, onToggle, disabled = false }: { flagged: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <Button type="button" variant="secondary" fullWidth aria-pressed={flagged} disabled={disabled} onClick={onToggle} data-testid="line-flag">
      <StarIcon size={20} />
      {flagged ? `${flagLabel}, köp nu` : `Markera som ${flagLabel.toLowerCase()}`}
    </Button>
  );
}
