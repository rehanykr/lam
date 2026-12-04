import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { DUR, EASE, REVEAL_STAGGER } from '../utils/motion';
import { WHATSAPP_DIRECT_URL } from '../utils/quoteLogic';

interface StickyContactSheetProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

/**
 * Persistent Call / WhatsApp floating liquid-glass button and two-option popup.
 * - Position: bottom 16px, right 16px (plus safe-area inset on mobile), fixed above page content.
 * - Main button has a static glass child (.sticky-contact-main-glass) that never fades or remounts.
 * - Options stay mounted at all times and animate via a single GSAP timeline (opacity & transform only).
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
  const mainButtonRef = useRef<HTMLButtonElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const hasOpenedOnceRef = useRef<boolean>(false);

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

  // Single GSAP timeline for open and close (staggered unfold from bottom-right)
  useEffect(() => {
    const scrimEl = scrimRef.current;
    const popupEl = popupRef.current;
    const callItem = callItemRef.current;
    const whatsappItem = whatsappItemRef.current;
    if (!scrimEl || !popupEl || !callItem || !whatsappItem) return;

    timelineRef.current?.kill();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isOpen) {
      hasOpenedOnceRef.current = true;

      if (prefersReducedMotion) {
        gsap.set(scrimEl, {
          opacity: 1,
          visibility: 'visible',
          pointerEvents: 'auto',
        });
        gsap.set(popupEl, {
          visibility: 'visible',
          pointerEvents: 'auto',
        });
        gsap.set([callItem, whatsappItem], {
          opacity: 1,
          y: 0,
          scale: 1,
          willChange: 'auto',
        });
        callLinkRef.current?.focus();
        return;
      }

      gsap.set(scrimEl, {
        visibility: 'visible',
        pointerEvents: 'auto',
      });
      gsap.set(popupEl, {
        visibility: 'visible',
        pointerEvents: 'auto',
      });
      gsap.set([callItem, whatsappItem], {
        willChange: 'transform, opacity',
      });

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set([callItem, whatsappItem], { willChange: 'auto' });
          callLinkRef.current?.focus();
        },
      });

      tl.to(
        scrimEl,
        {
          opacity: 1,
          duration: DUR.base,
          ease: EASE,
        },
        0
      );

      // Call rises first (nearest to the button), then WhatsApp (60ms stagger)
      tl.fromTo(
        [callItem, whatsappItem],
        {
          y: 20,
          scale: 0.85,
          opacity: 0,
        },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: DUR.slow,
          stagger: REVEAL_STAGGER,
          ease: EASE,
        },
        0
      );

      timelineRef.current = tl;
    } else {
      const shouldReturnFocus = hasOpenedOnceRef.current;

      if (prefersReducedMotion || !hasOpenedOnceRef.current) {
        gsap.set(scrimEl, {
          opacity: 0,
          visibility: 'hidden',
          pointerEvents: 'none',
        });
        gsap.set(popupEl, {
          visibility: 'hidden',
          pointerEvents: 'none',
        });
        gsap.set([callItem, whatsappItem], {
          y: 20,
          scale: 0.85,
          opacity: 0,
          willChange: 'auto',
        });
        if (shouldReturnFocus) {
          mainButtonRef.current?.focus();
        }
        return;
      }

      gsap.set([whatsappItem, callItem], {
        willChange: 'transform, opacity',
      });

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(scrimEl, {
            visibility: 'hidden',
            pointerEvents: 'none',
          });
          gsap.set(popupEl, {
            visibility: 'hidden',
            pointerEvents: 'none',
          });
          gsap.set([callItem, whatsappItem], { willChange: 'auto' });
          if (shouldReturnFocus) {
            mainButtonRef.current?.focus();
          }
        },
      });

      tl.to(
        scrimEl,
        {
          opacity: 0,
          duration: DUR.base,
          ease: EASE,
        },
        0
      );

      // Reverse: WhatsApp first, then Call (0.04s stagger)
      tl.to(
        [whatsappItem, callItem],
        {
          y: 20,
          scale: 0.85,
          opacity: 0,
          duration: DUR.base,
          stagger: 0.04,
          ease: EASE,
        },
        0
      );

      timelineRef.current = tl;
    }

    return () => {
      timelineRef.current?.kill();
    };
  }, [isOpen]);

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
              aria-hidden={isOpen}
              style={{ opacity: isOpen ? 0 : 1 }}
              className="sticky-contact-label-state absolute inset-0 inline-flex items-center justify-center whitespace-nowrap"
            >
              Contact
            </span>
            <span
              aria-hidden={!isOpen}
              style={{ opacity: isOpen ? 1 : 0 }}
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
              aria-hidden="true"
              style={{
                opacity: isOpen ? 0 : 1,
                transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)',
              }}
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
              aria-hidden="true"
              style={{
                opacity: isOpen ? 1 : 0,
                transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)',
              }}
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
