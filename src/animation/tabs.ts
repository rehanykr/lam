import { gsap, ScrollTrigger, d, TAB, EASE, EASE_IN, prefersReducedMotion } from './gsap';

/**
 * Sliding tab pill: one GSAP glide on transform x (0.45s power3.out). Starts the
 * same instant as the content leaving, so pill and content move as one. Safe to
 * interrupt: a new tap retargets from wherever the pill is.
 */
export function movePill(pill: HTMLElement | null, button: HTMLElement | null, animate: boolean) {
  if (!pill || !button) return;
  pill.style.width = `${button.offsetWidth}px`;
  gsap.to(pill, {
    x: button.offsetLeft,
    duration: animate ? d(TAB.pill) : 0,
    ease: EASE,
    overwrite: 'auto',
    force3D: true,
  });
}

/** Old tab content leaves: 0.15s power2.in, fading and sliding a few px against the travel */
export function tabContentOut(
  target: gsap.TweenTarget,
  direction: 1 | -1,
  onComplete: () => void,
  options: { x?: number } = {}
): gsap.core.Tween {
  gsap.killTweensOf(target);
  return gsap.to(target, {
    opacity: 0,
    x: -direction * (options.x ?? TAB.outShift),
    duration: d(TAB.out),
    ease: EASE_IN,
    force3D: true,
    onComplete,
  });
}

/**
 * The tab area's height glides from its old to its new value (0.3s power3.out)
 * instead of jumping, so the content below never snaps. Height is the one layout
 * property animated, and only on this wrapper. Returns the tween (or null).
 */
export function animateHeight(wrapper: HTMLElement | null, fromHeight: number | null) {
  if (!wrapper || fromHeight === null || prefersReducedMotion()) return null;
  gsap.killTweensOf(wrapper, 'height');
  gsap.set(wrapper, { clearProps: 'height' });
  const to = wrapper.offsetHeight;
  if (Math.abs(to - fromHeight) < 2) return null;
  return gsap.fromTo(
    wrapper,
    { height: fromHeight, overflow: 'hidden' },
    { height: to, duration: TAB.in, ease: EASE, clearProps: 'height,overflow' }
  );
}

/** Recalculate scroll positions once the page is idle (not mid-animation) */
let refreshQueued = 0;
export function refreshWhenIdle() {
  if (refreshQueued) return;
  const run = () => {
    refreshQueued = 0;
    ScrollTrigger.refresh();
  };
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  refreshQueued = w.requestIdleCallback ? w.requestIdleCallback(run, { timeout: 800 }) : window.setTimeout(run, 200);
}

/**
 * New tab content enters: the panel glides in 12px from the travel side and its
 * text lines rise 8px with a short stagger (0.3s power3.out each).
 */
export function tabPanelIn(
  panel: HTMLElement,
  direction: 1 | -1,
  textItems: ArrayLike<Element> | null,
  onComplete?: () => void
): gsap.core.Timeline {
  gsap.killTweensOf(panel);
  if (textItems && textItems.length) gsap.killTweensOf(textItems);

  const tl = gsap.timeline({ defaults: { ease: EASE, force3D: true }, onComplete });
  tl.fromTo(
    panel,
    { opacity: 1, x: direction * TAB.inShift },
    { opacity: 1, x: 0, duration: d(TAB.in), clearProps: 'transform,opacity' },
    0
  );
  if (textItems && textItems.length) {
    tl.fromTo(
      textItems,
      { opacity: 0, y: TAB.textRise },
      {
        opacity: 1,
        y: 0,
        duration: d(TAB.in),
        stagger: TAB.textStagger,
        clearProps: 'transform,opacity',
      },
      0
    );
  }
  return tl;
}
