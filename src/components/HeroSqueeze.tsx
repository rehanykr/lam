import React, { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP, MQ } from '../animation/gsap';

/**
 * Hero "squeeze": the section after the hero slides up over it as a rounded card.
 *
 * The hero is held in place with CSS position: sticky (not a ScrollTrigger pin), so
 * iOS keeps it glued to the card through momentum scrolling and the rubber-band
 * bounce at the top: no fixed/static switch, no jump. ScrollTrigger only scrubs a linear timeline (scrub: 0.1, so a fast flick never leaves the hero behind
 * the card) that scales the hero 1 -> 0.93, rounds its corners 0 -> 24px and dims it
 * slightly (.squeeze-inner), while a separate wrapper drifts the content up 40px
 * (.squeeze-parallax). Refreshed before the menu bar's trigger (refreshPriority 1).
 * Disabled for prefers-reduced-motion via gsap.matchMedia().
 */
export const HeroSqueeze: React.FC<{ hero: React.ReactNode; children: React.ReactNode }> = ({
  hero,
  children,
}) => {
  const scopeRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const parallaxRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const pin = pinRef.current;
      const inner = innerRef.current;
      const parallax = parallaxRef.current;
      const card = pin?.nextElementSibling as HTMLElement | null;
      if (!pin || !inner || !parallax || !card) return;

      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        scopeRef.current?.setAttribute('data-squeeze', 'on');

        // Stable viewport height (small viewport, address bar shown), so the mobile
        // browser bar showing or hiding never moves the pin start or zoom origin.
        const probe = document.createElement('div');
        probe.style.cssText =
          'position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
        document.body.appendChild(probe);
        const viewH = () => probe.offsetHeight || window.innerHeight;

        // Sticks once the hero's bottom edge is on screen (or straight away if it is
        // shorter than the viewport); the card then slides over it until it reaches the top.
        // Measured on the (non-sticky) scope, whose top is the hero's top
        const startFn = () => `top+=${Math.max(0, pin.offsetHeight - viewH())} top`;
        const setStickyTop = () =>
          pin.style.setProperty('--squeeze-top', `${Math.min(0, viewH() - pin.offsetHeight)}px`);
        setStickyTop();

        // Exact start state (scale 1, radius 0, opacity 1, no drift), no scrub catch-up
        const toStart = (self: ScrollTrigger) => {
          self.getTween()?.progress(1);
          self.animation?.progress(0);
        };

        // Linear (ease: none) so every pixel of scroll moves the hero equally,
        // including the last pixels on a fast flick back to the top.
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: scopeRef.current,
            start: startFn,
            endTrigger: card,
            end: 'top top',
            // 0.3 still trailed ~0.25 of the progress on a fast flick (measured at 390px,
            // 4x CPU); 0.1 keeps a touch of smoothing without visible lag
            scrub: 0.1,
            invalidateOnRefresh: true,
            // Pin first, then the menu bar morph (which starts at the same scroll 0)
            refreshPriority: 1,
            onLeaveBack: toStart,
            onRefresh: setStickyTop,
            onUpdate: (self) => {
              if (window.scrollY <= 0) toStart(self);
            },
          },
        });

        tl.fromTo(
          inner,
          { scale: 1, opacity: 1, clipPath: 'inset(0px round 0px)' },
          {
            scale: 0.93,
            opacity: 0.75,
            clipPath: 'inset(0px round 24px)',
            transformOrigin: () =>
              `50% ${Math.max(pin.offsetHeight / 2, pin.offsetHeight - viewH() / 2)}px`,
            force3D: true,
          },
          0
        );
        // Subtle parallax on its own wrapper: content drifts up a little slower than the scroll
        tl.fromTo(parallax, { y: 0 }, { y: -40, force3D: true }, 0);

        // Back at the very top: always settle on the exact start state
        const onScroll = () => {
          if (window.scrollY <= 0 && tl.scrollTrigger) toStart(tl.scrollTrigger);
        };
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
          window.removeEventListener('scroll', onScroll);
          probe.remove();
          pin.style.removeProperty('--squeeze-top');
          scopeRef.current?.setAttribute('data-squeeze', 'off');
        };
      });

      // Images above may change layout after load
      const onLoad = () => ScrollTrigger.refresh();
      window.addEventListener('load', onLoad);
      return () => window.removeEventListener('load', onLoad);
    },
    { scope: scopeRef }
  );

  return (
    <div ref={scopeRef} className="squeeze-scope" data-squeeze="off">
      <div ref={pinRef} className="squeeze-pin">
        <div ref={innerRef} className="squeeze-inner">
          <div ref={parallaxRef} className="squeeze-parallax">
            {hero}
          </div>
        </div>
      </div>
      {children}
    </div>
  );
};
