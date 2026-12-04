import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { revealImageOnce, revealOnce } from './motion';

gsap.registerPlugin(ScrollTrigger);

/**
 * Once-only section reveals, driven by data attributes:
 *
 * - `data-reveal`            the element fades up 12px when it enters the viewport
 * - `data-reveal-group`      its children (or the elements matching the attribute's
 *                            value, if it is a selector) fade up with a 60ms stagger
 * - `data-reveal-media`      an image layer inside a clipped frame fades in while
 *                            settling from scale 1.03 to 1
 *
 * Plays once per element. Anything already on screen when the page mounts is
 * shown immediately, and everything is skipped for prefers-reduced-motion.
 */
export function useSectionReveal(): void {
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        revealOnce(el, el);
      });

      document.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
        const value = group.dataset.revealGroup;
        // A bare attribute renders as "true" in React; anything else is a selector
        const selector = value && value !== 'true' ? value : null;
        const items = selector
          ? Array.from(group.querySelectorAll<HTMLElement>(selector))
          : (Array.from(group.children) as HTMLElement[]);
        revealOnce(items, group);
      });

      document.querySelectorAll<HTMLElement>('[data-reveal-media]').forEach((el) => {
        revealImageOnce(el, el.parentElement ?? el);
      });

      ScrollTrigger.refresh();
    });

    return () => ctx.revert();
  }, []);
}
