import { useEffect } from 'react';
import type { RefObject } from 'react';
import { ScrollTrigger, DUR, EASE, EASE_IN } from './gsap';

/**
 * One controller for the floating menu bar (top) and the Contact bar (bottom).
 * A single hidden/shown state and a single scroll listener drive both, so they
 * are always visible together and hidden together, and every change starts
 * both tweens in the same tick with the same motion:
 *   menu bar slides up out of view, Contact bar slides down out of view,
 *   0.3s, power3.out coming in and power2.in going out (translate + opacity);
 *   opacity only with reduced motion.
 * The motion is a CSS transition (.synced-bar in index.css) on the individual
 * `translate` property, so it runs on the compositor and stays smooth while the
 * page scrolls (Android), and never fights GSAP's scale on the Contact button.
 *
 * Rules (shared by both):
 * - Visible until the "Roofing Shingles" headline reaches the menu bar's bottom
 *   edge; crossing that point going down hides both straight away.
 * - Above that point: always visible.
 * - Below it: hide after 28px of scrolling down, show after 14px up.
 * - Hidden while a quote-form button or a footer link sits where either bar
 *   would cover it (checked against each bar's resting position).
 * - Visible at the very bottom of the page (unless the rule above applies).
 * - Held visible while the menu or the Contact options are open, or the menu
 *   has keyboard focus (each bar passes its own hold check).
 */

export const BAR_MOTION = { duration: DUR.base, show: EASE, hide: EASE_IN } as const;

type Edge = 'top' | 'bottom';
interface Bar {
  el: HTMLElement;
  edge: Edge;
  hold?: () => boolean;
}

const bars = new Set<Bar>();
let hidden = false;
let lastY = 0;
let acc = 0;
let wasPast = false;

const isHeld = () => {
  for (const b of bars) if (b.hold?.()) return true;
  return false;
};

/** The bar's current hide offset (live, also mid-transition) */
const currentY = (el: HTMLElement): number => {
  const t = getComputedStyle(el).translate;
  if (!t || t === 'none') return 0;
  return parseFloat(t.split(' ')[1] ?? '0') || 0;
};

/** Distance that takes a bar fully out of view past its own screen edge */
const offscreenY = (b: Bar) => {
  const r = b.el.getBoundingClientRect();
  const y = currentY(b.el);
  return b.edge === 'top' ? -(r.bottom - y + 16) : window.innerHeight - (r.top - y) + 16;
};

function render(instant = false) {
  // Read every distance first, then flip every bar: same frame, same timing
  const moves = [...bars].map((b) => ({ b, y: hidden ? offscreenY(b) : 0 }));
  for (const { b, y } of moves) {
    const el = b.el;
    if (instant) el.style.transition = 'none';
    el.style.setProperty('--bar-hide-y', `${Math.round(y)}px`);
    el.toggleAttribute('data-bar-hidden', hidden);
    if (instant) {
      void el.offsetWidth; // commit the jump before transitions come back
      el.style.transition = '';
    }
  }
  document.documentElement.toggleAttribute('data-bars-hidden', hidden);
}

export function setBarsHidden(next: boolean) {
  if (next && isHeld()) next = false;
  if (next === hidden) return;
  hidden = next;
  render();
}

/** Show both bars now and restart the scroll-distance count */
export function showBars() {
  acc = 0;
  lastY = Math.max(0, window.scrollY);
  setBarsHidden(false);
}

/** Things a bar must never cover: the inline quote form's buttons and the footer links */
const YIELD_AREAS = '#quote-section, footer';
const YIELD_TARGETS = 'button, a';

/** Yield areas currently on screen (IntersectionObserver), so the per-scroll
    check costs nothing for most of the page */
const visibleAreas = new Set<Element>();
let areaObserver: IntersectionObserver | null = null;
function observeAreas() {
  areaObserver?.disconnect();
  visibleAreas.clear();
  areaObserver = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visibleAreas.add(e.target);
      else visibleAreas.delete(e.target);
    }
  });
  document.querySelectorAll(YIELD_AREAS).forEach((a) => areaObserver!.observe(a));
}

/** True when a yield target overlaps the band either bar occupies at rest */
function coversYieldTarget(): boolean {
  if (bars.size === 0 || visibleAreas.size === 0) return false;
  const vh = window.innerHeight;
  const bands: Array<[number, number]> = [];
  for (const b of bars) {
    const r = b.el.getBoundingClientRect();
    const y = currentY(b.el);
    bands.push([r.top - y - 8, r.bottom - y + 8]);
  }
  const hits = (top: number, bottom: number) =>
    bands.some(([a, z]) => bottom > a && top < z);
  for (const area of visibleAreas as Set<HTMLElement>) {
    const ar = area.getBoundingClientRect();
    if (ar.bottom <= 0 || ar.top >= vh || !hits(ar.top, ar.bottom)) continue;
    for (const t of area.querySelectorAll<HTMLElement>(YIELD_TARGETS)) {
      const tr = t.getBoundingClientRect();
      if (tr.height > 0 && hits(tr.top, tr.bottom)) return true;
    }
  }
  return false;
}

function onScroll() {
  const y = Math.max(0, window.scrollY);
  const delta = y - lastY;
  lastY = y;

  if (isHeld()) {
    acc = 0;
    return setBarsHidden(false);
  }

  // Past the hide point once the headline's top reaches the menu bar's bottom edge
  // (positions measured once per layout change, not on every scroll event)
  const isPast = y >= hidePointY;
  const justCrossed = isPast && !wasPast;
  wasPast = isPast;

  if (coversYieldTarget()) {
    acc = 0;
    return setBarsHidden(true);
  }

  if (!isPast) {
    acc = 0;
    return setBarsHidden(false);
  }
  if (justCrossed && delta > 0) {
    acc = 0;
    return setBarsHidden(true);
  }
  if (y >= maxScrollY - 2) {
    acc = 0;
    return setBarsHidden(false);
  }
  if (delta === 0) return;
  if ((delta > 0 && acc < 0) || (delta < 0 && acc > 0)) acc = 0;
  acc += delta;
  if (acc >= 28) {
    acc = 28;
    setBarsHidden(true);
  } else if (acc <= -14) {
    acc = -14;
    setBarsHidden(false);
  }
}

/** Scroll position at which the headline's top meets the menu bar's bottom edge */
let hidePointY = Number.POSITIVE_INFINITY;
let maxScrollY = Number.POSITIVE_INFINITY;
function measure() {
  const headline = document.querySelector<HTMLElement>('#services h3');
  let top: Bar | undefined;
  for (const b of bars) if (b.edge === 'top') top = b;
  maxScrollY = document.documentElement.scrollHeight - window.innerHeight;
  if (!headline || !top) {
    hidePointY = Number.POSITIVE_INFINITY;
    return;
  }
  // The bar's bottom edge is the same attached or floating; ignore its hide offset
  const barBottom = top.el.getBoundingClientRect().bottom - currentY(top.el);
  hidePointY = headline.getBoundingClientRect().top + window.scrollY - barBottom;
}

function registerBar(bar: Bar): () => void {
  if (bars.size === 0) {
    lastY = Math.max(0, window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    ScrollTrigger.addEventListener('refresh', measure);
    observeAreas();
  }
  bar.el.classList.add('synced-bar');
  bars.add(bar);
  measure();
  // Join in the current state without animating
  render(true);
  return () => {
    bars.delete(bar);
    bar.el.classList.remove('synced-bar');
    bar.el.removeAttribute('data-bar-hidden');
    bar.el.style.removeProperty('--bar-hide-y');
    if (bars.size === 0) {
      window.removeEventListener('scroll', onScroll);
      ScrollTrigger.removeEventListener('refresh', measure);
      areaObserver?.disconnect();
      areaObserver = null;
      visibleAreas.clear();
    }
  };
}

/** Register a bar with the shared controller for the lifetime of the component */
export function useSyncedBar(
  ref: RefObject<HTMLElement | null>,
  edge: Edge,
  hold?: () => boolean
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return registerBar({ el, edge, hold });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, edge]);
}
