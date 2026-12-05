import { gsap, d, DUR, EASE } from './gsap';

/**
 * Sliding tab pill: GSAP transform x, 0.3s power3.out. Retargets from wherever
 * it is if tapped again mid-move. Width is set once (both tabs are 50/50), never
 * animated.
 */
export function movePill(pill: HTMLElement | null, button: HTMLElement | null, animate: boolean) {
  if (!pill || !button) return;
  pill.style.width = `${button.offsetWidth}px`;
  gsap.to(pill, {
    x: button.offsetLeft,
    duration: animate ? d(DUR.base) : 0,
    ease: EASE,
    overwrite: 'auto',
    force3D: true,
  });
}
