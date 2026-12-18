import type { ReactNode } from "react";
import type { IconProps } from "./icons";

// Färgglada ikoner (Inställningar → Utseende): the five menu icons drawn in several colours, a carrot that is orange with
// green leaves and so on. Only the app's own colour tokens (var(--warm) orange, var(--accent) green, var(--sky-ink) blue,
// var(--sand-ink) brown, var(--surface) for the cut-outs), so they follow the theme and the dark mode. Shown instead of the
// line icons while html[data-icons="color"] is set (globals.css); the line icons stay for everyone else.

const orange = "var(--warm)";
const green = "var(--accent)";
const blue = "var(--sky-ink)";
const brown = "var(--sand-ink)";
const cut = "var(--surface)";

function ColorSvg({ size = 24, className, children }: Pick<IconProps, "size" | "className"> & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

/** Recept: a green book with a cut-out curve and an orange bookmark. */
export function RecipesColorIcon(props: IconProps) {
  return (
    <ColorSvg {...props}>
      <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" fill={green} stroke={green} />
      <path d="M5 17a3 3 0 0 1 3-3h11" stroke={cut} />
      <path d="M14 4v6l1.8-1.4L17.6 10V4z" fill={orange} stroke={orange} strokeWidth={1} />
    </ColorSvg>
  );
}

/** Matsedel: a calendar with a blue header and rings, and two orange days. */
export function MealPlanColorIcon(props: IconProps) {
  return (
    <ColorSvg {...props}>
      <rect x="4" y="5" width="16" height="15" rx="3" fill={cut} stroke={blue} />
      <path d="M4 8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v2H4z" fill={blue} stroke={blue} />
      <path d="M9 3v4M15 3v4" stroke={blue} />
      <circle cx="9" cy="15" r="1.4" fill={orange} stroke="none" />
      <circle cx="15" cy="15" r="1.4" fill={green} stroke="none" />
    </ColorSvg>
  );
}

/** Inköpslista: a cart with an orange basket and brown wheels. */
export function CartColorIcon(props: IconProps) {
  return (
    <ColorSvg {...props}>
      <path d="M6.4 7H20.5l-2.2 8H7.7z" fill={orange} stroke={orange} />
      <path d="M3 4h2.5l2.2 11h10.6" stroke={brown} />
      <circle cx="9.5" cy="19.5" r="1.5" fill={brown} stroke={brown} />
      <circle cx="17" cy="19.5" r="1.5" fill={brown} stroke={brown} />
    </ColorSvg>
  );
}

/** Matvaror: an orange carrot with two cut-out stripes and green leaves. */
export function CarrotColorIcon(props: IconProps) {
  return (
    <ColorSvg {...props}>
      <path d="M11.5 7.5l5 5-11.4 6.9a.9.9 0 0 1-1.2-1.2z" fill={orange} stroke={orange} />
      <path d="M9.4 11.5l1.7 1.7M7.3 15.1l1.5 1.5" stroke={cut} strokeWidth={1.3} />
      <path d="M14 10l-1.2-5.5M14 10l5.5-1.2M14 10l3.4-3.9" stroke={green} strokeWidth={2} />
    </ColorSvg>
  );
}

/** Förråd: a brown box with an orange lid and a cut-out handle. */
export function BoxColorIcon(props: IconProps) {
  return (
    <ColorSvg {...props}>
      <path d="M5 9h14v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill={brown} stroke={brown} />
      <rect x="3" y="4" width="18" height="5" rx="1.5" fill={orange} stroke={orange} />
      <path d="M10 13.6h4" stroke={cut} />
    </ColorSvg>
  );
}
