import { gsap, Flip, ScrollTrigger, d, DUR, EASE, PILL_DUR, TAB_SHIFT } from './gsap';

/**
 * Shared sliding maroon pill for the segmented tab bars, animated with Flip:
 * capture state, move the pill to the target button, then Flip.from() the old state.
 */
export function movePill(
  pill: HTMLElement | null,
  button: HTMLElement | null,
  animate: boolean
): void {
  if (!pill || !button) return;
  const state = animate ? Flip.getState(pill) : null;
  pill.style.width = `${button.offsetWidth}px`;
  pill.style.left = `${button.offsetLeft}px`;
  if (state) {
    Flip.from(state, { duration: d(PILL_DUR), ease: EASE });
  }
}

/** Old tab content fades out while sliding a few px against the travel direction */
export function tabContentOut(
  target: HTMLElement,
  direction: 1 | -1,
  onComplete: () => void
): gsap.core.Tween {
  gsap.killTweensOf(target);
  return gsap.to(target, {
    opacity: 0,
    x: -direction * TAB_SHIFT,
    duration: d(DUR.base),
    ease: EASE,
    onComplete,
  });
}

/**
 * New tab content: one timeline that fades/slides the content in from the travel
 * direction and, in parallel, eases the container from its old to its new height.
 */
export function tabContentIn(
  target: HTMLElement,
  direction: 1 | -1,
  container: HTMLElement | null,
  fromHeight: number | null,
  onComplete?: () => void
): gsap.core.Timeline {
  gsap.killTweensOf(target);
  const tl = gsap.timeline({
    defaults: { ease: EASE },
    onComplete: () => {
      ScrollTrigger.refresh();
      onComplete?.();
    },
  });

  tl.fromTo(
    target,
    { opacity: 0, x: direction * TAB_SHIFT },
    { opacity: 1, x: 0, duration: d(DUR.base), clearProps: 'transform,opacity' },
    0
  );

  if (container && fromHeight != null) {
    const toHeight = container.offsetHeight;
    if (Math.abs(toHeight - fromHeight) >= 1) {
      tl.fromTo(
        container,
        { height: fromHeight, overflow: 'hidden' },
        { height: toHeight, duration: d(DUR.base), clearProps: 'height,overflow' },
        0
      );
    }
  }
  return tl;
}
