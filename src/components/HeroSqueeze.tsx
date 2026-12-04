import React, { useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP, EASE, MQ } from '../animation/gsap';

/**
 * Hero "squeeze": the section after the hero slides up over it as a rounded card.
 *
 * ScrollTrigger pins the hero (pinSpacing: false, so the next section overlaps it)
 * and scrubs a timeline (scrub: 0.6) that scales the hero 1 -> 0.93, rounds its
 * corners 0 -> 24px, dims it slightly and drifts its content up 40px (parallax).
 * Disabled for prefers-reduced-motion via gsap.matchMedia().
 */
export const HeroSqueeze: React.FC<{ hero: React.ReactNode; children: React.ReactNode }> = ({
  hero,
  children,
}) => {
  const scopeRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const pin = pinRef.current;
      const inner = innerRef.current;
      const card = pin?.nextElementSibling as HTMLElement | null;
      if (!pin || !inner || !card) return;

      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        scopeRef.current?.setAttribute('data-squeeze', 'on');

        // Pin once the hero's bottom edge is on screen (or straight away if it is
        // shorter than the viewport) and release when the card reaches the top.
        const startFn = () =>
          pin.offsetHeight > window.innerHeight ? 'bottom bottom' : 'top top';

        const tl = gsap.timeline({
          defaults: { ease: EASE },
          scrollTrigger: {
            trigger: pin,
            start: startFn,
            endTrigger: card,
            end: 'top top',
            pin: true,
            pinSpacing: false,
            scrub: 0.6,
            invalidateOnRefresh: true,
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
              `50% ${Math.max(pin.offsetHeight / 2, pin.offsetHeight - window.innerHeight / 2)}px`,
            force3D: true,
          },
          0
        );
        // Subtle parallax: content drifts up a little slower than the scroll
        tl.fromTo(inner.firstElementChild, { y: 0 }, { y: -40 }, 0);

        return () => scopeRef.current?.setAttribute('data-squeeze', 'off');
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
          {hero}
        </div>
      </div>
      {children}
    </div>
  );
};
