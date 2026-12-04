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
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger, Flip, Draggable, InertiaPlugin);

/** The single easing curve used everywhere */
export const EASE = 'power3.out';

/** Duration tokens (seconds) */
export const DUR = {
  fast: 0.15,
  base: 0.25,
  slow: 0.4,
} as const;

/** Tab pill slide duration (requested ~300ms) */
export const PILL_DUR = 0.3;

/** Distances */
export const REVEAL_Y = 12;
export const STAGGER = 0.06;
export const TAB_SHIFT = 8;
export const STEP_SHIFT = 24;
export const PRESS_SCALE = 0.97;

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

export { gsap, ScrollTrigger, Flip, Draggable, InertiaPlugin, useGSAP };
