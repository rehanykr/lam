import React, { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP, DUR, EASE, STAGGER, prefersReducedMotion } from '../animation/gsap';
import { WHATSAPP_DIRECT_URL } from '../utils/quoteLogic';
import { useLiquidGlass } from '../animation/liquidGlass';

interface StickyContactSheetProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

/**
 * Persistent Call / WhatsApp floating liquid-glass button and two-option popup.
 * - Position: bottom 16px, right 16px (plus safe-area inset on mobile), fixed above page content.
 * - Main button has a static glass child (.sticky-contact-main-glass) that never fades or remounts.
 * - Options stay mounted at all times and animate via a single GSAP timeline (opacity & transform only),
 *   played forward to open and reversed to close.
 * - The whole button stays out of view over the hero, slides up once the hero is covered, and
 *   tucks away while the page is scrolled down fast.
 * - Call is a native <a href="tel:+917306156061"> with no click handler or preventDefault.
 */
export const StickyContactSheet: React.FC<StickyContactSheetProps> = ({
  isOpen,
  onToggle,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const callItemRef = useRef<HTMLDivElement>(null);
  const whatsappItemRef = useRef<HTMLDivElement>(null);
  const callLinkRef = useRef<HTMLAnchorElement>(null);
  const whatsappLinkRef = useRef<HTMLAnchorElement>(null);
  const mainButtonRef = useRef<HTMLButtonElement>(null);
  // Liquid Glass (maroon-tinted) on the main button and both options
  useLiquidGlass([
    [mainButtonRef, { id: 'lg-contact-main', scale: -24 }],
    [callLinkRef, { id: 'lg-contact-call', scale: -24 }],
    [whatsappLinkRef, { id: 'lg-contact-whatsapp', scale: -24 }],
  ]);
  const contactLabelRef = useRef<HTMLSpanElement>(null);
  const closeLabelRef = useRef<HTMLSpanElement>(null);
  const phoneIconRef = useRef<SVGSVGElement>(null);
  const closeIconRef = useRef<SVGSVGElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const isOpenRef = useRef<boolean>(isOpen);
  isOpenRef.current = isOpen;

  // Escape key & outside tap handler while open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    const handlePointerDownOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        containerRef.current &&
        !containerRef.current.contains(target)
      ) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDownOutside);
    document.addEventListener('touchstart', handlePointerDownOutside, { passive: true });
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDownOutside);
      document.removeEventListener('touchstart', handlePointerDownOutside);
    };
  }, [isOpen, onClose]);

  const setPopupInteractive = (on: boolean) => {
    const value = on
      ? { visibility: 'visible', pointerEvents: 'auto' }
      : { visibility: 'hidden', pointerEvents: 'none' };
    gsap.set([scrimRef.current, popupRef.current], value);
  };

  // One paused timeline: Call rises first (nearest the button), then WhatsApp,
  // while the label crossfades and the icon turns 90 degrees
  useGSAP(
    () => {
      const scrimEl = scrimRef.current;
      const items = [callItemRef.current, whatsappItemRef.current];
      if (!scrimEl || !items[0] || !items[1]) return;

      timelineRef.current = gsap
        .timeline({
          paused: true,
          defaults: { ease: EASE },
          onComplete: () => callLinkRef.current?.focus(),
          onReverseComplete: () => {
            setPopupInteractive(false);
            mainButtonRef.current?.focus();
          },
        })
        .fromTo(scrimEl, { opacity: 0 }, { opacity: 1, duration: DUR.base }, 0)
        .fromTo(
          items,
          { y: 20, scale: 0.85, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: DUR.slow, stagger: STAGGER },
          0
        )
        .to(contactLabelRef.current, { opacity: 0, duration: DUR.base }, 0)
        .to(closeLabelRef.current, { opacity: 1, duration: DUR.base }, 0)
        .to(phoneIconRef.current, { opacity: 0, rotation: 90, duration: DUR.base }, 0)
        .fromTo(
          closeIconRef.current,
          { opacity: 0, rotation: -90 },
          { opacity: 1, rotation: 0, duration: DUR.base },
          0
        );
    },
    { scope: containerRef }
  );

  // Play forward on open, reverse on close
  useGSAP(
    () => {
      const tl = timelineRef.current;
      if (!tl) return;
      if (isOpen) {
        setPopupInteractive(true);
        if (prefersReducedMotion()) {
          tl.progress(1).pause();
          callLinkRef.current?.focus();
        } else {
          tl.timeScale(1).play();
        }
      } else if (tl.progress() > 0) {
        if (prefersReducedMotion()) {
          tl.progress(0).pause();
          setPopupInteractive(false);
          mainButtonRef.current?.focus();
        } else {
          tl.timeScale(1.5).reverse();
        }
      }
    },
    { dependencies: [isOpen], scope: containerRef }
  );

  // Show after the hero; hide while scrolling down fast; back when slowing or scrolling up
  useGSAP(
    () => {
      const el = containerRef.current;
      const services = document.getElementById('services');
      if (!el || !services) return;

      const btn = mainButtonRef.current;
      if (!btn) return;

      let shown = false;
      let pastHero = false;

      // Same motion as the header bar: the button glides out of view past the bottom
      // edge while fading (0.4s power3.out each way) and glides back. Only the main
      // button moves, so the fixed scrim and the popup are never inside a transform.
      const hiddenY = () =>
        btn.offsetHeight + (window.innerHeight - el.getBoundingClientRect().bottom) + 16;

      const setShown = (next: boolean, instant = false) => {
        if (isOpenRef.current) next = true;
        if (next === shown && !instant) return;
        shown = next;
        const reduced = prefersReducedMotion();
        gsap.to(btn, {
          y: next || reduced ? 0 : hiddenY(),
          opacity: next ? 1 : 0,
          pointerEvents: next ? 'auto' : 'none',
          duration: instant ? 0 : reduced ? 0.2 : DUR.slow,
          ease: EASE,
          overwrite: 'auto',
          onComplete: () => {
            if (next) gsap.set(btn, { clearProps: 'transform' });
          },
        });
      };

      setShown(false, true);

      const FAST = 1400; // px per second
      const st = ScrollTrigger.create({
        trigger: services,
        start: 'top 40%',
        end: 'max',
        onToggle: (self) => {
          pastHero = self.isActive;
          setShown(pastHero);
        },
        onUpdate: (self) => {
          if (!pastHero) return;
          const v = self.getVelocity();
          if (v > FAST) setShown(false);
          else if (v < FAST / 3) setShown(true);
        },
      });

      const onScrollEnd = () => setShown(pastHero);
      ScrollTrigger.addEventListener('scrollEnd', onScrollEnd);
      pastHero = st.isActive;
      if (pastHero) setShown(true);

      return () => ScrollTrigger.removeEventListener('scrollEnd', onScrollEnd);
    },
    { scope: containerRef }
  );

  // Passive bubble listener on the popup container so choosing an option closes the popup
  // without putting any onClick or preventDefault on the native <a> elements.
  const handlePopupClickBubble = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target && target.closest('a')) {
      window.requestAnimationFrame(() => {
        onClose();
      });
    }
  };

  return (
    <div
      ref={containerRef}
      style={{
        right: 'calc(16px + env(safe-area-inset-right, 0px))',
        bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
      }}
      className="fixed z-[45] flex flex-col items-end pointer-events-auto"
    >
      {/* Faint scrim (rgba(43,39,36,0.12), opacity only, no blur) behind the popup */}
      <div
        ref={scrimRef}
        onClick={onClose}
        aria-hidden="true"
        className="sticky-contact-scrim"
      />

      {/* Always-mounted popup options container (flex-col-reverse places Call nearest to the button) */}
      <div
        id="sticky-contact-popup"
        ref={popupRef}
        role="group"
        aria-label="Call or WhatsApp Lamdec Roofings"
        aria-hidden={!isOpen}
        onClick={handlePopupClickBubble}
        style={{ visibility: 'hidden', pointerEvents: 'none' }}
        className="relative z-[45] mb-[10px] flex flex-col-reverse items-end gap-[10px]"
      >
        {/* Option 1 (nearest to button, first in DOM/focus order): Real tel: anchor */}
        <div ref={callItemRef} className="sticky-contact-option-item">
          <a
            ref={callLinkRef}
            href="tel:+917306156061"
            aria-label="Call Lamdec Roofings on +91 73061 56061"
            tabIndex={isOpen ? 0 : -1}
            className="sticky-contact-option-link"
          >
            <span>Call</span>
          </a>
        </div>

        {/* Option 2 (above Call): Real WhatsApp anchor */}
        <div ref={whatsappItemRef} className="sticky-contact-option-item">
          <a
            ref={whatsappLinkRef}
            href={WHATSAPP_DIRECT_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp Lamdec Roofings"
            tabIndex={isOpen ? 0 : -1}
            className="sticky-contact-option-link"
          >
            <span>WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Main Floating Pill Button (never remounts; solid flat #99193A style, 160x52) */}
      <button
        ref={mainButtonRef}
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls="sticky-contact-popup"
        className="sticky-contact-main-btn relative z-[45] pointer-events-auto"
      >
        {/* Foreground content: crossfading label ("Contact" / "Close") + 90-degree rotating icon */}
        <span className="relative z-10 inline-flex items-center justify-center gap-[8px] pointer-events-none">
          <span className="relative inline-flex items-center justify-center w-[58px] h-[18px]">
            <span
              ref={contactLabelRef}
              aria-hidden={isOpen}
              className="sticky-contact-label-state absolute inset-0 inline-flex items-center justify-center whitespace-nowrap"
            >
              Contact
            </span>
            <span
              ref={closeLabelRef}
              aria-hidden={!isOpen}
              style={{ opacity: 0 }}
              className="sticky-contact-label-state absolute inset-0 inline-flex items-center justify-center whitespace-nowrap"
            >
              Close
            </span>
          </span>

          <span className="relative inline-flex items-center justify-center w-[16px] h-[16px] shrink-0">
            {/* Resting phone icon */}
            <svg
              width="15"
              height="15"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              ref={phoneIconRef}
              aria-hidden="true"
              className="sticky-contact-icon-state absolute inset-0 m-auto"
            >
              <path
                d="M14.1 11.25V13.15C14.1 13.68 13.67 14.11 13.14 14.07C10.95 13.91 8.87 13.16 7.05 11.98C5.36 10.9 3.93 9.47 2.85 7.78C1.67 5.95 0.92 3.86 0.76 1.69C0.72 1.16 1.15 0.73 1.68 0.73H3.58C4.05 0.73 4.46 1.07 4.53 1.54C4.61 2.15 4.76 2.75 4.98 3.32C5.11 3.66 5.03 4.05 4.77 4.31L3.96 5.12C4.87 6.72 6.19 8.04 7.79 8.95L8.6 8.14C8.86 7.88 9.25 7.8 9.59 7.93C10.16 8.15 10.76 8.3 11.37 8.38C11.85 8.45 12.19 8.86 12.19 9.34L14.1 11.25Z"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            {/* Open (X) close icon */}
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              ref={closeIconRef}
              aria-hidden="true"
              style={{ opacity: 0, transform: 'rotate(-90deg)' }}
              className="sticky-contact-icon-state absolute inset-0 m-auto"
            >
              <path
                d="M3 3L11 11M11 3L3 11"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </span>
      </button>
    </div>
  );
};
