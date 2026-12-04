import { gsap, useGSAP, DUR, MQ, PRESS_SCALE } from './gsap';

const PRESSABLE = 'button, [role="button"], a.quote-cta-btn, .sticky-contact-option-link';
const LIFTABLE = '.quote-cta-btn, .sticky-contact-option-link';
/** Liquid Glass buttons: squash a little on press and spring back like a drop */
const GLASS = '.sticky-contact-main-btn, .sticky-contact-option-link';

/**
 * Site-wide micro-interactions, delegated from the document:
 * - press feedback: scale 0.97 while a button is held
 * - Liquid Glass buttons press wider-and-flatter and release with a soft spring
 * - hover lift (mouse only): CTA pills rise 2px
 * Both are off for prefers-reduced-motion.
 */
export function useInteractionFeedback(): void {
  useGSAP((_context, contextSafe) => {
    if (!contextSafe) return;
    const mm = gsap.matchMedia();

    mm.add(MQ.motion, () => {
      let pressed: HTMLElement | null = null;

      const onDown = contextSafe((e: PointerEvent) => {
        if (e.button !== 0) return;
        const el = (e.target as Element | null)?.closest<HTMLElement>(PRESSABLE);
        if (!el || (el as HTMLButtonElement).disabled) return;
        pressed = el;
        if (el.matches(GLASS)) {
          gsap.to(el, { scaleX: 0.98, scaleY: 0.94, duration: DUR.fast, overwrite: 'auto' });
        } else {
          gsap.to(el, { scale: PRESS_SCALE, duration: DUR.fast, overwrite: 'auto' });
        }
      });

      const onUp = contextSafe(() => {
        if (!pressed) return;
        if (pressed.matches(GLASS)) {
          gsap.to(pressed, {
            scaleX: 1,
            scaleY: 1,
            duration: 0.6,
            ease: 'elastic.out(1, 0.45)',
            overwrite: 'auto',
          });
        } else {
          gsap.to(pressed, { scale: 1, duration: DUR.fast, overwrite: 'auto' });
        }
        pressed = null;
      });

      document.addEventListener('pointerdown', onDown, { passive: true });
      document.addEventListener('pointerup', onUp, { passive: true });
      document.addEventListener('pointercancel', onUp, { passive: true });
      window.addEventListener('blur', onUp);

      return () => {
        document.removeEventListener('pointerdown', onDown);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        window.removeEventListener('blur', onUp);
      };
    });

    mm.add(`${MQ.motion} and ${MQ.hover}`, () => {
      const onOver = contextSafe((e: PointerEvent) => {
        const el = (e.target as Element | null)?.closest<HTMLElement>(LIFTABLE);
        if (!el || el.contains(e.relatedTarget as Node | null)) return;
        gsap.to(el, { y: -2, duration: DUR.fast, overwrite: 'auto' });
      });
      const onOut = contextSafe((e: PointerEvent) => {
        const el = (e.target as Element | null)?.closest<HTMLElement>(LIFTABLE);
        if (!el || el.contains(e.relatedTarget as Node | null)) return;
        gsap.to(el, { y: 0, duration: DUR.fast, overwrite: 'auto' });
      });
      document.addEventListener('pointerover', onOver, { passive: true });
      document.addEventListener('pointerout', onOut, { passive: true });
      return () => {
        document.removeEventListener('pointerover', onOver);
        document.removeEventListener('pointerout', onOut);
      };
    });
  });
}
