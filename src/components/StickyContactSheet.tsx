import React, { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from '../animation/gsap';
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
 * - Stays out of view over the hero; after that it tucks away while scrolling down and
 *   comes back only where its resting spot is clear of text and controls.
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

  // One paused timeline (~0.34s): the options rise out of the button (Call first,
  // then WhatsApp) while the label crossfades and the icon turns 90 degrees.
  // Close plays it in reverse at 1.6x (~0.21s).
  useGSAP(
    () => {
      const scrimEl = scrimRef.current;
      const items = [callItemRef.current, whatsappItemRef.current];
      if (!scrimEl || !items[0] || !items[1]) return;

      timelineRef.current = gsap
        .timeline({
          paused: true,
          onComplete: () => callLinkRef.current?.focus({ preventScroll: true }),
          onReverseComplete: () => {
            setPopupInteractive(false);
            mainButtonRef.current?.focus({ preventScroll: true });
          },
        })
        .fromTo(scrimEl, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' }, 0)
        .fromTo(
          items,
          { y: (i: number) => 62 * (i + 1), scale: 0.9, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.3, stagger: 0.05, ease: 'power3.out', force3D: true },
          0
        )
        .to(contactLabelRef.current, { opacity: 0, duration: 0.15, ease: 'power1.out' }, 0)
        .to(closeLabelRef.current, { opacity: 1, duration: 0.15, ease: 'power1.out' }, 0)
        .to(phoneIconRef.current, { opacity: 0, rotation: 90, duration: 0.2, ease: 'power2.out' }, 0)
        .fromTo(
          closeIconRef.current,
          { opacity: 0, rotation: -90 },
          { opacity: 1, rotation: 0, duration: 0.2, ease: 'power2.out' },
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
          callLinkRef.current?.focus({ preventScroll: true });
        } else {
          tl.timeScale(1).play();
        }
      } else if (tl.progress() > 0) {
        if (prefersReducedMotion()) {
          tl.progress(0).pause();
          setPopupInteractive(false);
        } else {
          tl.timeScale(1.6).reverse();
        }
      }
    },
    { dependencies: [isOpen], scope: containerRef }
  );

  // Close when the page is scrolled more than 10px while open
  useEffect(() => {
    if (!isOpen) return;
    const startY = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > 10) onClose();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isOpen, onClose]);

  // Appear / hide on scroll (strict: only shows where its spot is clear).
  // - Hidden over the hero, until the services card has covered it.
  // - Hidden after 40px of scrolling down; may come back after 20px up or ~200ms idle.
  // - Comes back only if nothing readable or tappable sits under its resting spot
  //   (text, links, buttons, inputs, tabs); if content slides under it, it hides.
  //   After hiding for that reason it waits for idle before trying again.
  // - Always hidden while the quote form or the footer reaches the bottom 120px.
  // Motion: y 84px + opacity, 0.3s power2.out (opacity only with reduced motion).
  useGSAP(
    () => {
      const el = containerRef.current;
      const btn = mainButtonRef.current;
      const services = document.getElementById('services');
      if (!el || !btn) return;

      const quote = document.getElementById('quote-section');
      const footer = document.querySelector<HTMLElement>('footer');
      const header = document.querySelector<HTMLElement>('header');

      let shown = false;
      let pastHero = false;
      let blockedByContent = false;
      let lastY = window.scrollY;
      let downAcc = 0;
      let upAcc = 0;
      let idleTimer = 0;
      let lastCheck = 0;

      const setShown = (next: boolean, instant = false) => {
        if (isOpenRef.current) next = true;
        if (next === shown && !instant) return;
        shown = next;
        const reduced = prefersReducedMotion();
        gsap.to(btn, {
          y: next || reduced ? 0 : 84,
          opacity: next ? 1 : 0,
          pointerEvents: next ? 'auto' : 'none',
          duration: instant ? 0 : reduced ? 0.2 : 0.3,
          ease: 'power2.out',
          overwrite: 'auto',
          force3D: true,
        });
      };

      const INTERACTIVE = 'a, button, input, select, textarea, label, [role="radio"], [role="tab"], [role="button"]';
      const PAD = 4;
      type Box = { left: number; right: number; top: number; bottom: number };
      const hits = (a: Box, r: Box) =>
        a.right > r.left - PAD && a.left < r.right + PAD && a.bottom > r.top - PAD && a.top < r.bottom + PAD;
      // Does any visible text of `root` (or its descendants) overlap the rect?
      const textOverlaps = (root: Element, r: Box) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        let n = walker.nextNode();
        let checked = 0;
        while (n && checked < 400) {
          checked++;
          if (n.textContent && n.textContent.trim()) {
            const parent = n.parentElement;
            if (parent && hits(parent.getBoundingClientRect(), r)) {
              range.selectNodeContents(n);
              for (const box of Array.from(range.getClientRects())) if (hits(box, r)) return true;
            }
          }
          n = walker.nextNode();
        }
        return false;
      };
      // Resting rect of the button (ignores its own y tween)
      const restRect = (): Box => {
        const r = btn.getBoundingClientRect();
        const y = Number(gsap.getProperty(btn, 'y')) || 0;
        return { left: r.left, right: r.right, top: r.top - y, bottom: r.bottom - y };
      };
      const spotIsClear = () => {
        const r = restRect();
        const seen = new Set<Element>();
        for (let ix = 0; ix < 5; ix++) {
          for (let iy = 0; iy < 3; iy++) {
            const x = r.left + PAD + ((r.right - r.left - 2 * PAD) * ix) / 4;
            const y = r.top + PAD + ((r.bottom - r.top - 2 * PAD) * iy) / 2;
            // Deepest page element under this point
            const node = document
              .elementsFromPoint(x, y)
              .find((e) => !el.contains(e) && !(header && header.contains(e)));
            if (!node || seen.has(node)) continue;
            seen.add(node);
            if (node.closest(INTERACTIVE)) return false;
          }
        }
        // Text or controls inside those elements that overlap the button
        for (const node of seen) {
          for (const c of Array.from(node.querySelectorAll(INTERACTIVE))) {
            if (hits(c.getBoundingClientRect(), r)) return false;
          }
          if (textOverlaps(node, r)) return false;
        }
        return true;
      };
      const nearBottom = (node: HTMLElement | null) =>
        !!node && node.getBoundingClientRect().top < window.innerHeight - 120 &&
        node.getBoundingClientRect().bottom > 0;
      const allowed = () => pastHero && !nearBottom(quote) && !nearBottom(footer);

      const tryShow = (fromIdle: boolean) => {
        if (!allowed()) return setShown(false);
        if (blockedByContent && !fromIdle) return;
        if (spotIsClear()) {
          blockedByContent = false;
          setShown(true);
        } else {
          blockedByContent = true;
          setShown(false);
        }
      };

      const onIdle = () => tryShow(true);

      const onScroll = () => {
        const y = window.scrollY;
        const dy = y - lastY;
        lastY = y;
        window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(onIdle, 200);
        if (isOpenRef.current) return;

        if (!allowed()) {
          downAcc = upAcc = 0;
          return setShown(false);
        }
        if (dy > 0) {
          downAcc += dy;
          upAcc = 0;
          if (downAcc > 40) setShown(false);
        } else if (dy < 0) {
          upAcc -= dy;
          downAcc = 0;
          if (upAcc > 20 && !shown) tryShow(false);
        }
        // While shown, hide as soon as content slides under it
        const now = performance.now();
        if (shown && now - lastCheck > 100 && ((lastCheck = now), !spotIsClear())) {
          blockedByContent = true;
          setShown(false);
        }
      };

      setShown(false, true);

      const st = services
        ? ScrollTrigger.create({
            trigger: services,
            start: 'top 10%',
            end: 'max',
            onToggle: (self) => {
              pastHero = self.isActive;
              if (pastHero) tryShow(true);
              else setShown(false);
            },
          })
        : null;
      pastHero = st ? st.isActive : true;
      if (pastHero) tryShow(true);

      window.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        window.removeEventListener('scroll', onScroll);
        window.clearTimeout(idleTimer);
      };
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
