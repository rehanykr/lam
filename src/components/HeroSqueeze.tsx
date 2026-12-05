import React, { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP, MQ } from '../animation/gsap';

/**
 * Hero "squeeze": the section after the hero slides up over it as a rounded card.
 *
 * The hero is held in place with CSS position: sticky (not a ScrollTrigger pin), so
 * iOS keeps it glued to the card through momentum scrolling and the rubber-band
 * bounce at the top: no fixed/static switch, no jump. ScrollTrigger only scrubs a linear timeline (scrub: 0.1, so a fast flick never leaves the hero behind
 * the card), compositor-only (transform + opacity, nothing repaints while scrolling):
 * - .squeeze-inner: a statically rounded wrapper, scaled 1 -> 0.93 and dimmed slightly
 * - .squeeze-shadow: a static shadow layer, scaled with it and faded in
 * - .squeeze-backdrop: the maroon backdrop behind the rounded corners, faded in
 * - .squeeze-parallax: the content drifts up 40px
 * will-change is set only while the trigger is active. Refreshed before the menu
 * bar's trigger (refreshPriority 1).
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
  const shadowRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const pin = pinRef.current;
      const inner = innerRef.current;
      const parallax = parallaxRef.current;
      const shadow = shadowRef.current;
      const backdrop = backdropRef.current;
      const card = pin?.nextElementSibling as HTMLElement | null;
      if (!pin || !inner || !parallax || !shadow || !backdrop || !card) return;
      const layers = [inner, parallax, shadow, backdrop];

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

        // GPU layers only while the squeeze is running
        const promote = (on: boolean) =>
          gsap.set(layers, { willChange: on ? 'transform, opacity' : 'auto' });

        // Exact start state (scale 1, opacity 1, no drift), no scrub catch-up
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
            onEnter: () => promote(true),
            onEnterBack: () => promote(true),
            // Off once the scrub has settled past the end
            onScrubComplete: (self) => {
              if (!self.isActive) promote(false);
            },
            onLeaveBack: (self) => {
              toStart(self);
              promote(false);
            },
            onRefresh: setStickyTop,
            onUpdate: (self) => {
              if (window.scrollY <= 0) toStart(self);
            },
          },
        });

        const origin = () =>
          `50% ${Math.max(pin.offsetHeight / 2, pin.offsetHeight - viewH() / 2)}px`;
        tl.fromTo(
          inner,
          { scale: 1, opacity: 1 },
          { scale: 0.93, opacity: 0.75, transformOrigin: origin, force3D: true },
          0
        );
        tl.fromTo(
          shadow,
          { scale: 1, opacity: 0 },
          { scale: 0.93, opacity: 1, transformOrigin: origin, force3D: true },
          0
        );
        tl.fromTo(backdrop, { opacity: 0 }, { opacity: 1 }, 0);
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
          gsap.set(layers, { clearProps: 'willChange' });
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
        <div ref={backdropRef} className="squeeze-backdrop" aria-hidden="true" />
        <div ref={shadowRef} className="squeeze-shadow" aria-hidden="true" />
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
