import { useEffect } from 'react';
import type { RefObject } from 'react';
import { gsap, prefersReducedMotion } from './gsap';

/**
 * One controller for the floating menu bar (top) and the Contact bar (bottom).
 * A single hidden/shown state and a single scroll listener drive both, so they
 * are always visible together and hidden together, and every change starts
 * both tweens in the same tick with the same motion:
 *   menu bar slides up out of view, Contact bar slides down out of view,
 *   0.3s power2.out (y + opacity), opacity only with reduced motion.
 *
 * Rules (shared by both):
 * - Visible until the "Roofing Shingles" headline reaches the menu bar's bottom
 *   edge; crossing that point going down hides both straight away.
 * - Above that point: always visible.
 * - Below it: hide after 28px of scrolling down, show after 14px up.
 * - Visible at the very bottom of the page.
 * - Held visible while the menu or the Contact options are open, or the menu
 *   has keyboard focus (each bar passes its own hold check).
 */

export const BAR_MOTION = { duration: 0.3, ease: 'power2.out' } as const;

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

/** Distance that takes a bar fully out of view past its own screen edge */
const offscreenY = (b: Bar) => {
  const r = b.el.getBoundingClientRect();
  const y = Number(gsap.getProperty(b.el, 'y')) || 0;
  return b.edge === 'top' ? -(r.bottom - y + 16) : window.innerHeight - (r.top - y) + 16;
};

function render(instant = false) {
  const reduced = prefersReducedMotion();
  // Read every distance first, then start every tween: same tick, same timing
  const moves = [...bars].map((b) => ({ b, y: hidden && !reduced ? offscreenY(b) : 0 }));
  for (const { b, y } of moves) {
    gsap.to(b.el, {
      y,
      opacity: hidden ? 0 : 1,
      pointerEvents: hidden ? 'none' : 'auto',
      duration: instant ? 0 : reduced ? 0.2 : BAR_MOTION.duration,
      ease: BAR_MOTION.ease,
      overwrite: 'auto',
      force3D: true,
    });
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

function onScroll() {
  const y = Math.max(0, window.scrollY);
  const delta = y - lastY;
  lastY = y;

  if (isHeld()) {
    acc = 0;
    return setBarsHidden(false);
  }

  // Past the hide point once the headline's top reaches the menu bar's bottom edge
  const headline = document.querySelector<HTMLElement>('#services h3');
  let top: Bar | undefined;
  for (const b of bars) if (b.edge === 'top') top = b;
  let isPast = false;
  if (headline && top) {
    const barBottom =
      top.el.getBoundingClientRect().bottom - (Number(gsap.getProperty(top.el, 'y')) || 0);
    isPast = headline.getBoundingClientRect().top <= barBottom;
  }
  const justCrossed = isPast && !wasPast;
  wasPast = isPast;

  if (!isPast) {
    acc = 0;
    return setBarsHidden(false);
  }
  if (justCrossed && delta > 0) {
    acc = 0;
    return setBarsHidden(true);
  }
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  if (y >= maxY - 2) {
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

function registerBar(bar: Bar): () => void {
  if (bars.size === 0) {
    lastY = Math.max(0, window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  bars.add(bar);
  // Join in the current state without animating
  render(true);
  return () => {
    bars.delete(bar);
    gsap.killTweensOf(bar.el, 'y,opacity,pointerEvents');
    gsap.set(bar.el, { clearProps: 'transform,opacity,pointerEvents' });
    if (bars.size === 0) window.removeEventListener('scroll', onScroll);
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
