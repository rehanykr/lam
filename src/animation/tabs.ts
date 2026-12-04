import { gsap, Flip, ScrollTrigger, d, TAB } from './gsap';

/**
 * Shared sliding maroon pill for the segmented tab bars, animated with Flip:
 * capture state, move the pill to the target button, then Flip.from() the old state.
 * Long, soft settle (0.4s power4.out, the same curve the original CSS pill used).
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
    Flip.from(state, { duration: d(TAB.pill), ease: TAB.pillEase });
  }
}

/**
 * Old tab content: a quick fade (0.14s) while sliding a few px against the travel
 * direction, so the swap happens almost immediately after the tap.
 */
export function tabContentOut(
  target: gsap.TweenTarget,
  direction: 1 | -1,
  onComplete: () => void,
  options: { x?: number; duration?: number } = {}
): gsap.core.Tween {
  gsap.killTweensOf(target);
  return gsap.to(target, {
    opacity: 0,
    x: -direction * (options.x ?? TAB.outShift),
    duration: d(options.duration ?? TAB.out),
    ease: TAB.ease,
    force3D: true,
    onComplete,
  });
}

/**
 * New tab content: the panel (photo included) is shown at full opacity straight
 * away and glides 16px in from the travel side, while its text lines fade up
 * one after another. No height animation: layout changes once, at the swap.
 */
export function tabPanelIn(
  panel: HTMLElement,
  direction: 1 | -1,
  textItems: ArrayLike<Element> | null,
  onComplete?: () => void
): gsap.core.Timeline {
  gsap.killTweensOf(panel);
  if (textItems && textItems.length) gsap.killTweensOf(textItems);
  ScrollTrigger.refresh();

  const tl = gsap.timeline({ defaults: { ease: TAB.ease, force3D: true }, onComplete });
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
        duration: d(TAB.text),
        stagger: TAB.textStagger,
        clearProps: 'transform,opacity',
      },
      0
    );
  }
  return tl;
}
