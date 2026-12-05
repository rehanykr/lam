import React, { useEffect, useRef } from 'react';

/** Overlay opacity once the white section fully covers the hero */
const SHADE_MAX = 0.4;

/** The menu bar's bottom edge: the glass turns on once the white section passes under it */
const HEADER_BOTTOM_PX = 72;

/**
 * Hero "squeeze", the cheapest possible version:
 * - The hero is position: sticky; top: 0. Nothing animates on it.
 * - The white section after it slides over it with normal scrolling (static rounded
 *   top corners and a static shadow, see .squeeze-scope in index.css).
 * - A black overlay on the hero goes from opacity 0 to 0.4 as it is covered:
 *   - CSS scroll-driven animation (animation-timeline) where supported, zero JS per frame;
 *   - otherwise ONE passive scroll listener + requestAnimationFrame that reads
 *     scrollY and writes the overlay's opacity, nothing else.
 * - Once the white section has passed under the menu bar, <html data-past-hero> turns the
 *   bar's glass (backdrop-filter) on; an IntersectionObserver sets it, not a scroll handler.
 * Layout is measured only on resize (ResizeObserver), never while scrolling.
 */
export const HeroSqueeze: React.FC<{ hero: React.ReactNode; children: React.ReactNode }> = ({
  hero,
  children,
}) => {
  const scopeRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scope = scopeRef.current;
    const pin = pinRef.current;
    const shade = shadeRef.current;
    const sentinel = sentinelRef.current;
    if (!scope || !pin || !shade || !sentinel) return;

    const root = document.documentElement;
    let heroH = pin.offsetHeight;
    let viewH = window.innerHeight;

    // Scroll range over which the hero is covered: starts once its bottom edge is on screen
    let start = 0;
    let span = 1;
    const measure = () => {
      heroH = pin.offsetHeight;
      viewH = window.innerHeight;
      start = Math.max(0, heroH - viewH);
      span = Math.max(1, Math.min(heroH, viewH));
      scope.style.setProperty('--hero-h', `${heroH}px`);
    };
    measure();

    const cssDriven =
      typeof CSS !== 'undefined' &&
      CSS.supports('animation-timeline: view()') &&
      CSS.supports('timeline-scope: --a');

    let frame = 0;
    const render = () => {
      frame = 0;
      const t = Math.min(1, Math.max(0, (window.scrollY - start) / span));
      shade.style.opacity = String(t * SHADE_MAX);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const onResize = () => {
      measure();
      if (!cssDriven) onScroll();
    };

    const ro = new ResizeObserver(onResize);
    ro.observe(pin);
    window.addEventListener('resize', onResize, { passive: true });
    if (!cssDriven) {
      window.addEventListener('scroll', onScroll, { passive: true });
      render();
    }

    // Glass on the menu bar only once the hero is covered
    const io = new IntersectionObserver(
      ([entry]) => {
        const past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        root.toggleAttribute('data-past-hero', past);
      },
      { rootMargin: `-${HEADER_BOTTOM_PX}px 0px 0px 0px` }
    );
    io.observe(sentinel);

    return () => {
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
      root.removeAttribute('data-past-hero');
    };
  }, []);

  return (
    <div ref={scopeRef} className="squeeze-scope">
      {/* Same height as the hero, in normal flow: drives the overlay's view timeline */}
      <div ref={sentinelRef} className="squeeze-sentinel" aria-hidden="true" />
      <div ref={pinRef} className="squeeze-pin">
        {hero}
        <div ref={shadeRef} className="squeeze-shade" aria-hidden="true" />
      </div>
      {children}
    </div>
  );
};
