import { gsap, ScrollTrigger, useGSAP, DUR, MQ, REVEAL_Y, STAGGER } from './gsap';

function isOnScreen(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.height > 0 && r.top < window.innerHeight && r.bottom > 0;
}

/**
 * Once-only section reveals with ScrollTrigger.batch().
 *
 * Markup:
 * - `data-reveal`        element fades up 12px
 * - `data-reveal-group`  its children (or elements matching the value, if it is a
 *                        selector) fade up 12px with a 0.06s stagger
 * - `data-reveal-media`  image layer inside a clipped frame fades in from scale 1.03
 *
 * Anything already on screen when the page mounts is left visible, so nothing
 * above the fold waits. Skipped entirely for prefers-reduced-motion.
 * `ready` re-runs the setup (reverting the previous one) once lazy-loaded
 * sections have mounted, so their reveal markup is picked up too.
 */
export function useReveals(ready = true): void {
  useGSAP(() => {
    if (!ready) return;
    const mm = gsap.matchMedia();

    mm.add(MQ.motion, () => {
      const blocks: HTMLElement[] = [];
      document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => blocks.push(el));
      document.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
        const value = group.dataset.revealGroup;
        // A bare attribute renders as "true" in React; anything else is a selector
        const items =
          value && value !== 'true'
            ? group.querySelectorAll<HTMLElement>(value)
            : (group.children as HTMLCollectionOf<HTMLElement>);
        Array.from(items).forEach((el) => blocks.push(el));
      });

      const pendingBlocks = blocks.filter((el) => !isOnScreen(el));
      if (pendingBlocks.length > 0) {
        gsap.set(pendingBlocks, { opacity: 0, y: REVEAL_Y });
        ScrollTrigger.batch(pendingBlocks, {
          start: 'top 88%',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              duration: DUR.slow,
              stagger: STAGGER,
              overwrite: true,
              clearProps: 'transform',
            }),
        });
      }

      const media = Array.from(
        document.querySelectorAll<HTMLElement>('[data-reveal-media]')
      ).filter((el) => !isOnScreen(el));
      if (media.length > 0) {
        gsap.set(media, { opacity: 0, scale: 1.03 });
        ScrollTrigger.batch(media, {
          start: 'top 92%',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              opacity: 1,
              scale: 1,
              duration: DUR.slow,
              stagger: STAGGER,
              overwrite: true,
              clearProps: 'transform,opacity',
            }),
        });
      }
    });
  }, { dependencies: [ready], revertOnUpdate: true });
}
