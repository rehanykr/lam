/**
 * Shared GSAP configuration for the whole site.
 *
 * - Registers every plugin once (import this module instead of 'gsap' directly).
 * - One easing curve and three duration tokens.
 * - Media queries used with gsap.matchMedia() so every animation respects
 *   prefers-reduced-motion and mobile/desktop differences.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger, Flip);

/**
 * One motion system:
 * - entering / settling: power3.out
 * - leaving: power2.in
 * - durations: 0.15 (feedback, exits), 0.3 (most moves), 0.45 (larger moves)
 */
export const EASE = 'power3.out';
export const EASE_IN = 'power2.in';

/** Duration tokens (seconds) */
export const DUR = {
  fast: 0.15,
  base: 0.3,
  slow: 0.45,
} as const;

/** Distances */
export const REVEAL_Y = 12;
export const STAGGER = 0.06;
export const STEP_SHIFT = 24;
export const PRESS_SCALE = 0.97;

/**
 * Tab toggles (Sloped/Flat, Shingles/Stone-coated, Malappuram/Nadapuram).
 * Pill and content form one 0.45s move: content leaves (0.15s) while the pill
 * starts its 0.45s glide, then the new content and the height settle (0.3s)
 * as the pill lands.
 */
export const TAB = {
  pill: 0.45,
  out: 0.15,
  outShift: 8,
  in: 0.3,
  inShift: 12,
  textRise: 8,
  textStagger: 0.03,
} as const;

gsap.defaults({ ease: EASE, duration: DUR.base });

/** Media query conditions for gsap.matchMedia() */
export const MQ = {
  motion: '(prefers-reduced-motion: no-preference)',
  reduce: '(prefers-reduced-motion: reduce)',
  mobile: '(max-width: 639px)',
  desktop: '(min-width: 640px)',
  hover: '(hover: hover) and (pointer: fine)',
} as const;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(MQ.reduce).matches
  );
}

/** Duration helper: 0 when the user prefers reduced motion */
export function d(seconds: number): number {
  return prefersReducedMotion() ? 0 : seconds;
}

export { gsap, ScrollTrigger, Flip, useGSAP };
