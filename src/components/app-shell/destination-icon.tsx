import type { Destination } from "./destinations";

/**
 * A destination's icon in the tab bar and the side menu (ikoner.html, variant
 * B): the grey line icon, or, on the current destination, its filled twin in
 * accent. A destination without a filled twin (Inställningar, Hjälp och tips)
 * keeps its line icon with a soft fill when current.
 */
export function DestinationIcon({ destination, current, size }: { destination: Destination; current: boolean; size: number }) {
  const { Icon, FilledIcon, ColorIcon } = destination;
  const plain = current && FilledIcon ? <FilledIcon size={size} className="text-accent" /> : <Icon size={size} tinted={current} />;
  if (!ColorIcon) return plain;
  // Both are in the page and html[data-icons="color"] (globals.css, set before first paint) shows one of them. Divs, not spans:
  // the label stays the first span of the link.
  return (
    <>
      <div className="flex" data-icon-plain>
        {plain}
      </div>
      <div className="flex" data-icon-color>
        <ColorIcon size={size} />
      </div>
    </>
  );
}
