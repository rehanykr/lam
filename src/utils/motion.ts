import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Shared motion tokens. Keep in sync with the CSS custom properties in
 * index.css (--ease-out, --dur-fast, --dur-base, --dur-slow).
 *
 * One easing curve for the whole site: ease-out cubic.
 * GSAP 'power2.out' === cubic-bezier(0.33, 1, 0.68, 1).
 */
export const EASE = 'power2.out';
export const EASE_CSS = 'cubic-bezier(0.33, 1, 0.68, 1)';

/** Durations in seconds (GSAP) */
export const DUR = {
  fast: 0.15,
  base: 0.25,
  slow: 0.4,
} as const;

/** Ease-out cubic as a plain function, for scroll-progress mapping */
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

/** Horizontal shift (px) used when tab content swaps */
export const TAB_SHIFT_PX = 8;
/** Vertical offset (px) for once-only section reveals */
export const REVEAL_Y_PX = 12;
/** Stagger (s) between cards in a list */
export const REVEAL_STAGGER = 0.06;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

type Targets = gsap.TweenTarget;

function isInViewport(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.top < window.innerHeight && r.bottom > 0;
}

function toElementList(targets: Targets): HTMLElement[] {
  return gsap.utils.toArray<HTMLElement>(targets);
}

/**
 * Fade + rise 12px once when `trigger` enters the viewport. Plays once only.
 * Elements already on screen when this runs are left visible (nothing above
 * the fold waits to appear). Must be called inside a gsap.context().
 */
export function revealOnce(
  targets: Targets,
  trigger: Element,
  options: { stagger?: number; start?: string } = {}
): void {
  const els = toElementList(targets);
  if (els.length === 0) return;
  if (prefersReducedMotion() || isInViewport(trigger)) {
    gsap.set(els, { clearProps: 'opacity,transform' });
    return;
  }

  gsap.set(els, { opacity: 0, y: REVEAL_Y_PX, force3D: true });
  ScrollTrigger.create({
    trigger,
    start: options.start ?? 'top 88%',
    once: true,
    onEnter: () => {
      gsap.to(els, {
        opacity: 1,
        y: 0,
        duration: DUR.slow,
        ease: EASE,
        stagger: options.stagger ?? REVEAL_STAGGER,
        force3D: true,
        overwrite: 'auto',
        clearProps: 'transform,willChange',
      });
    },
  });
}

/**
 * Gentle image reveal: fade in while settling from scale 1.03 to 1. Once only.
 * Apply to the image layer inside a clipped frame, so the frame itself
 * never changes size. Must be called inside a gsap.context().
 */
export function revealImageOnce(targets: Targets, trigger?: Element): void {
  const els = toElementList(targets);
  els.forEach((el) => {
    const trig = trigger ?? el;
    if (prefersReducedMotion() || isInViewport(trig)) return;
    gsap.set(el, { opacity: 0, scale: 1.03, force3D: true });
    ScrollTrigger.create({
      trigger: trig,
      start: 'top 92%',
      once: true,
      onEnter: () => {
        gsap.to(el, {
          opacity: 1,
          scale: 1,
          duration: DUR.slow * 2,
          ease: EASE,
          force3D: true,
          overwrite: 'auto',
          clearProps: 'transform,opacity,willChange',
        });
      },
    });
  });
}

/**
 * Tab content out: fade while sliding a few px opposite to the travel
 * direction. direction 1 = moving to a later tab, -1 = going back.
 */
export function tabContentOut(
  targets: Targets,
  direction: 1 | -1,
  onComplete: () => void
): void {
  gsap.killTweensOf(targets);
  gsap.to(targets, {
    opacity: 0,
    x: -direction * TAB_SHIFT_PX,
    duration: DUR.base,
    ease: EASE,
    force3D: true,
    onComplete,
  });
}

/** Tab content in: fade in from the travel direction. */
export function tabContentIn(
  targets: Targets,
  direction: 1 | -1,
  onComplete?: () => void
): void {
  gsap.killTweensOf(targets);
  gsap.fromTo(
    targets,
    { opacity: 0, x: direction * TAB_SHIFT_PX },
    {
      opacity: 1,
      x: 0,
      duration: DUR.base,
      ease: EASE,
      force3D: true,
      clearProps: 'transform,opacity',
      onComplete,
    }
  );
}

/**
 * Smoothly resize a container from a previously captured height to its new
 * natural height, so content below never jumps when two tabs differ in height.
 */
export function animateHeightFrom(el: HTMLElement | null, fromHeight: number | null): void {
  if (!el || fromHeight == null) return;
  const toHeight = el.offsetHeight;
  if (Math.abs(toHeight - fromHeight) < 1) return;
  gsap.killTweensOf(el, 'height');
  gsap.fromTo(
    el,
    { height: fromHeight, overflow: 'hidden' },
    {
      height: toHeight,
      duration: DUR.base,
      ease: EASE,
      clearProps: 'height,overflow',
      onComplete: () => ScrollTrigger.refresh(),
    }
  );
}

/** Quote form step: slide in from the right going forward, from the left going back. */
export function stepEnter(el: HTMLElement | null, direction: 1 | -1): void {
  if (!el) return;
  gsap.killTweensOf(el);
  gsap.fromTo(
    el,
    { opacity: 0, x: direction * 24 },
    {
      opacity: 1,
      x: 0,
      duration: DUR.base,
      ease: EASE,
      force3D: true,
      clearProps: 'transform,opacity',
    }
  );
}

/** Progress bar fill: animate scaleX between two fractions. */
export function animateProgress(el: HTMLElement | null, from: number, to: number): void {
  if (!el) return;
  gsap.killTweensOf(el);
  gsap.fromTo(
    el,
    { scaleX: from },
    { scaleX: to, duration: DUR.slow, ease: EASE, transformOrigin: '0% 50%' }
  );
}
