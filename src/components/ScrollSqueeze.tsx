import React, { useLayoutEffect, useRef } from 'react';
import { easeOutCubic } from '../utils/motion';

/**
 * "Squeeze" scroll transition, used only for Hero -> Services.
 *
 * Wraps a section (`covered`) and the section that follows it (`children`).
 * The covered section is pinned with `position: sticky` while the following
 * section (a card with rounded top corners) scrolls up over it. As the card
 * rises, the covered section scales 1 -> 0.93, gains rounded corners
 * (0 -> 24px), dims slightly (opacity 1 -> 0.75) and drifts up 40px
 * (parallax). Scroll progress is mapped through the shared ease-out curve.
 *
 * - Modern browsers: pure CSS scroll-driven animation (see index.css,
 *   `.squeeze-*`), driven by a named view timeline on the card.
 * - Others: a passive scroll listener + requestAnimationFrame that writes
 *   the same transform / opacity / clip-path values.
 * - prefers-reduced-motion: no pinning and no animation.
 *
 * JS is also used in both paths to set the sticky `top` (so a section taller
 * than the viewport pins only once its bottom edge is visible) and the scroll
 * range of the effect.
 */
export const ScrollSqueeze: React.FC<{ covered: React.ReactNode; children: React.ReactNode }> = ({
  covered,
  children,
}) => {
  const scopeRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const scope = scopeRef.current;
    const pin = pinRef.current;
    const inner = innerRef.current;
    if (!scope || !pin || !inner) return;

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cssSupported =
      typeof CSS !== 'undefined' &&
      CSS.supports('animation-timeline: --a') &&
      CSS.supports('timeline-scope: --a') &&
      CSS.supports('view-timeline-name: --a');

    let rafId = 0;
    let lastP = -1;

    const getCard = () => pin.nextElementSibling as HTMLElement | null;

    // Distance the card travels from its start position to the viewport top.
    // Normally one viewport height; less when the card is already visible on load
    // (short hero), so the effect always starts at 0 at the top of the page.
    let travel = window.innerHeight || 1;

    const updateLayout = () => {
      const vh = window.innerHeight || 1;
      const h = pin.offsetHeight;
      pin.style.setProperty('--squeeze-top', `${Math.min(0, vh - h)}px`);
      const card = getCard();
      if (card) {
        const docTop = card.getBoundingClientRect().top + window.scrollY;
        travel = Math.max(1, Math.min(vh, docTop));
        scope.style.setProperty('--squeeze-start', `${vh - travel}px`);
        scope.style.setProperty('--squeeze-end', `${vh}px`);
      }
    };

    const applyFallback = () => {
      rafId = 0;
      const card = getCard();
      if (!card) return;
      const top = card.getBoundingClientRect().top;
      const linear = Math.min(1, Math.max(0, (travel - top) / travel));
      if (linear === lastP) return;
      lastP = linear;
      const p = easeOutCubic(linear);
      inner.style.transform = `translate3d(0,${(-40 * p).toFixed(2)}px,0) scale(${1 - 0.07 * p})`;
      inner.style.opacity = String(1 - 0.25 * p);
      inner.style.clipPath = `inset(0 round ${24 * p}px)`;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(applyFallback);
    };

    const clearFallback = () => {
      inner.style.transform = '';
      inner.style.opacity = '';
      inner.style.clipPath = '';
      lastP = -1;
    };

    let listening = false;
    const setup = () => {
      const reduced = reducedMq.matches;
      scope.dataset.squeeze = reduced ? 'off' : cssSupported ? 'css' : 'js';
      const wantJs = !reduced && !cssSupported;
      if (wantJs && !listening) {
        window.addEventListener('scroll', onScroll, { passive: true });
        listening = true;
        onScroll();
      } else if (!wantJs && listening) {
        window.removeEventListener('scroll', onScroll);
        listening = false;
        clearFallback();
      }
    };

    const onResize = () => {
      updateLayout();
      lastP = -1;
      if (listening) onScroll();
    };

    updateLayout();
    setup();

    const ro = new ResizeObserver(onResize);
    ro.observe(pin);
    window.addEventListener('resize', onResize, { passive: true });
    reducedMq.addEventListener('change', setup);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      reducedMq.removeEventListener('change', setup);
      if (rafId) cancelAnimationFrame(rafId);
      clearFallback();
    };
  }, []);

  return (
    <div ref={scopeRef} className="squeeze-scope" data-squeeze="off">
      <div ref={pinRef} className="squeeze-pin">
        <div ref={innerRef} className="squeeze-inner">
          {covered}
        </div>
      </div>
      {children}
    </div>
  );
};
