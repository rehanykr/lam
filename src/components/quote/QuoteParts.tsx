import React, { useEffect, useRef } from "react";
import {
  Home,
  Building2,
  Factory,
  HelpCircle,
  Check,
  Ruler,
  MapPin,
  User,
  Layers,
  type LucideIcon,
} from "lucide-react";
import type { QuoteFormData } from "../../utils/quoteLogic";

/**
 * Shared visual pieces of the quote wizard (page section + menu pop-up).
 * Visual only: every handler, value and label comes from the caller unchanged.
 */

const ICON = { strokeWidth: 1.5, "aria-hidden": true } as const;

/* ---------- Roof line drawings (same 1.5 stroke as lucide) ---------- */

export const SlopedRoofIcon: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 16.5 16 6l13 10.5" />
    <path d="M7 13.3V26h18V13.3" />
    <path d="M13.5 26v-6.5h5V26" />
    <path d="M21.5 10.2V6.5h2.5v5.7" />
  </svg>
);

export const FlatRoofIcon: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 10h24" />
    <path d="M4 10V8h24v2" />
    <path d="M6 10v16h20V10" />
    <path d="M13.5 26v-6.5h5V26" />
    <path d="M10 14.5h3M19 14.5h3" />
  </svg>
);

/** House outline drawn at a fixed stroke, sized per area bracket so size reads visually */
const HouseOutline: React.FC<{ size: number }> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5 * (24 / size)}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 11 12 4l9 7" />
    <path d="M5.5 9.2V20h13V9.2" />
  </svg>
);

const AREA_ICON_SIZES = [16, 20, 25, 30];

export const WhatsAppIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 2.2a9.8 9.8 0 0 0-8.4 14.8L2.2 21.8l4.9-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.9a8.1 8.1 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 1 1 12 20.1Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.3-.4.7-1.3.1-.1 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.9-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.2-.2-.4-.3Z" />
  </svg>
);

/* ---------- Option visuals ---------- */

export type OptionKind = "property" | "roof" | "material";

const PROPERTY_ICONS: Record<string, LucideIcon> = {
  House: Home,
  Commercial: Building2,
  Industrial: Factory,
};

const MATERIAL_PHOTOS: Record<string, string> = {
  Shingles: "/quote/shingles.webp",
  "Stone-coated": "/quote/stone-coated.webp",
};

function OptionVisual({ kind, option }: { kind: OptionKind; option: string }) {
  if (kind === "property") {
    const Icon = PROPERTY_ICONS[option] ?? HelpCircle;
    return <Icon size={30} {...ICON} />;
  }
  if (kind === "roof") {
    if (option === "Sloped") return <SlopedRoofIcon />;
    if (option === "Flat") return <FlatRoofIcon />;
    return <HelpCircle size={28} {...ICON} />;
  }
  const photo = MATERIAL_PHOTOS[option];
  return (
    <span className="quote-card__media" aria-hidden="true">
      {photo ? (
        <img
          src={photo}
          alt=""
          width={400}
          height={250}
          decoding="async"
          draggable={false}
        />
      ) : (
        <HelpCircle size={26} {...ICON} />
      )}
    </span>
  );
}

/** Material swatches are tiny; fetch them up front so step 3 never pops in late */
export function usePreloadQuoteSwatches(): void {
  useEffect(() => {
    Object.values(MATERIAL_PHOTOS).forEach((src) => {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
    });
  }, []);
}

/* ---------- Cards ---------- */

interface OptionCardProps {
  kind: OptionKind;
  option: string;
  selected: boolean;
  onSelect: () => void;
  /** 'radio' keeps role=radio + aria-checked; 'pressed' keeps aria-pressed */
  mode: "radio" | "pressed";
  className?: string;
}

export const OptionCard: React.FC<OptionCardProps> = ({
  kind,
  option,
  selected,
  onSelect,
  mode,
  className = "",
}) => {
  const a11y =
    mode === "radio"
      ? {
          role: "radio" as const,
          "aria-checked": selected,
          "aria-label": option,
        }
      : { "aria-pressed": selected };
  return (
    <button
      type="button"
      {...a11y}
      onClick={onSelect}
      className={`quote-card${kind === "material" ? " quote-card--media" : ""} ${className}`}
    >
      <span className="quote-card__check" aria-hidden="true">
        <Check size={12} strokeWidth={2.5} />
      </span>
      <span className="quote-card__icon">
        <OptionVisual kind={kind} option={option} />
      </span>
      <span className="quote-card__label">{option}</span>
    </button>
  );
};

export const AreaCard: React.FC<{
  range: string;
  index: number;
  active: boolean;
  onSelect: () => void;
}> = ({ range, index, active, onSelect }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onSelect}
    className="quote-card quote-card--area"
  >
    <span className="quote-card__check" aria-hidden="true">
      <Check size={12} strokeWidth={2.5} />
    </span>
    <span className="quote-card__icon quote-card__icon--area">
      <HouseOutline size={AREA_ICON_SIZES[index] ?? 24} />
    </span>
    <span className="quote-card__label tabular-nums">{range}</span>
  </button>
);

/* ---------- Inputs ---------- */

const FIELD_ICONS = { area: Ruler, pincode: MapPin, name: User } as const;

export const QuoteField: React.FC<{
  icon: keyof typeof FIELD_ICONS;
  children: React.ReactNode;
}> = ({ icon, children }) => {
  const Icon = FIELD_ICONS[icon];
  return (
    <div className="quote-field">
      <Icon size={20} className="quote-field__icon" {...ICON} />
      {children}
    </div>
  );
};

/* ---------- Review rows ---------- */

export const ReviewIcon: React.FC<{ label: string; data: QuoteFormData }> = ({
  label,
  data,
}) => {
  let icon: React.ReactNode;
  switch (label) {
    case "Property": {
      const Icon = PROPERTY_ICONS[data.property] ?? Home;
      icon = <Icon size={20} {...ICON} />;
      break;
    }
    case "Roof":
      icon =
        data.roof === "Flat" ? (
          <FlatRoofIcon size={22} />
        ) : data.roof === "Sloped" ? (
          <SlopedRoofIcon size={22} />
        ) : (
          <HelpCircle size={20} {...ICON} />
        );
      break;
    case "Material":
      icon = <Layers size={20} {...ICON} />;
      break;
    case "Area":
      icon = <Ruler size={20} {...ICON} />;
      break;
    case "Pincode":
      icon = <MapPin size={20} {...ICON} />;
      break;
    default:
      icon = <User size={20} {...ICON} />;
  }
  return <span className="quote-review__icon">{icon}</span>;
};

/* ---------- Motion helpers ---------- */

/**
 * Direction of the last step change (1 forward, -1 back, 0 first render) and the
 * step it came from. Drives the CSS @starting-style slide and the progress bar start.
 */
export function useStepMotion(step: number): { dir: 0 | 1 | -1; from: number } {
  const prev = useRef(step);
  const state = useRef<{ dir: 0 | 1 | -1; from: number }>({
    dir: 0,
    from: step,
  });
  if (prev.current !== step) {
    state.current = { dir: step > prev.current ? 1 : -1, from: prev.current };
    prev.current = step;
  }
  return state.current;
}

/** Thin progress bar: transform scaleX only, CSS transition */
export const QuoteProgress: React.FC<{
  step: number;
  from: number;
  total: number;
  className?: string;
}> = ({ step, from, total, className = "" }) => (
  <div
    className={`quote-progress ${className}`}
    role="progressbar"
    aria-valuenow={Math.round((step / total) * 100)}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-label="Quote wizard progress"
  >
    <div
      className="quote-progress__fill"
      style={
        {
          transform: `scaleX(${step / total})`,
          "--quote-progress-from": String(from / total),
        } as React.CSSProperties
      }
    />
  </div>
);
