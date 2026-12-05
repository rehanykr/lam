import React, { useState, useEffect, useRef, useCallback } from 'react';
import { gsap, ScrollTrigger, useGSAP, DUR, EASE, STAGGER, MQ, d, prefersReducedMotion } from '../animation/gsap';
import { LogoSlot } from './LogoSlot';
import { useLiquidGlass } from '../animation/liquidGlass';
import { useSyncedBar, showBars } from '../animation/bars';

interface HeaderProps {
  onNavigate: (sectionId: string) => void;
  onOpenQuote: (e?: React.MouseEvent<HTMLElement>) => void;
  onMenuOpenChange?: (isOpen: boolean) => void;
}

const NAV_ITEMS = [
  { label: 'Services', href: '#services' },
  { label: 'Materials', href: '#materials' },
  { label: 'How we work', href: '#how-we-work' },
  { label: 'Our Work', href: '#our-work' },
  { label: 'Quote', href: '#quote-section' },
  { label: 'Locations', href: '#locations' },
];

export const Header: React.FC<HeaderProps> = ({
  onNavigate,
  onOpenQuote,
  onMenuOpenChange,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);

  const headerRootRef = useRef<HTMLElement>(null);
  const headerBarRef = useRef<HTMLDivElement>(null);
  // Liquid Glass on the bar itself (refraction on Chromium, frosted blur elsewhere)
  useLiquidGlass([[headerBarRef, { id: 'lg-header', scale: -30 }]]);
  const menuDialogRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuLabelRef = useRef<HTMLSpanElement>(null);
  const closeLabelRef = useRef<HTMLSpanElement>(null);
  const menuIconRef = useRef<SVGSVGElement>(null);
  const menuTlRef = useRef<gsap.core.Timeline | null>(null);
  const pendingCloseRef = useRef<{ returnFocus: boolean; afterClose?: () => void }>({
    returnFocus: true,
  });
  const onMenuOpenChangeRef = useRef(onMenuOpenChange);
  onMenuOpenChangeRef.current = onMenuOpenChange;
  const mobileMenuOpenRef = useRef<boolean>(false);

  const { contextSafe } = useGSAP({ scope: headerRootRef });

  // Attached -> floating over the first 200px of scroll (one scrubbed timeline,
  // scrub 0.4; fast flicks skip the catch-up). The bar itself never changes layout: the logo and Menu button stay
  // exactly where they are. Only its glass layer moves, transform + opacity only:
  // at the top it is scaled up to the full-width strip from the screen's top edge
  // (and transparent, as before); it then shrinks to the pill while fading in.
  // After 200px it holds the floating bar. Reduced motion keeps the floating bar.
  const glassLayerRef = useRef<HTMLSpanElement>(null);
  useGSAP(
    () => {
      const header = headerRootRef.current;
      const bar = headerBarRef.current;
      const glass = glassLayerRef.current;
      if (!header || !bar || !glass) return;

      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const desktop = () => window.innerWidth >= 1024;
        const inset = () => (desktop() ? 20 : 12);
        const safeTop = () => parseFloat(getComputedStyle(header).paddingTop) || 0;
        const fullW = () => document.documentElement.clientWidth;
        // Full width at the top, and tall enough to reach the screen's top edge
        // (origin: bottom centre, which is where the strip and the pill line up)
        const fromScaleX = () => fullW() / Math.max(1, bar.offsetWidth);
        const fromScaleY = () => (bar.offsetHeight + inset() + safeTop()) / Math.max(1, bar.offsetHeight);

        const setFloating = (on: boolean) => {
          if ((bar.dataset.floating === 'true') !== on) bar.dataset.floating = on ? 'true' : 'false';
        };
        setFloating(false);
        const promote = (on: boolean) =>
          gsap.set(glass, { willChange: on ? 'transform, opacity' : 'auto' });

        const tl = gsap.timeline({
          defaults: { ease: 'none', duration: 1 },
          scrollTrigger: {
            start: 0,
            end: 200,
            scrub: 0.4,
            invalidateOnRefresh: true,
            refreshPriority: 0,
            // GPU layer only while the morph runs: on when entering, off once the
            // scrub has settled outside the range
            onToggle: (self) => {
              if (self.isActive) promote(true);
            },
            onScrubComplete: (self) => {
              if (!self.isActive) promote(false);
            },
            // Fast flick (or a jump past 200px): land on the end state at once
            // instead of letting the 0.4s scrub trail behind the finger
            onUpdate: (self) => {
              if (Math.abs(self.getVelocity()) > 1500) self.getTween()?.progress(1);
            },
            onLeave: (self) => {
              self.getTween()?.progress(1);
            },
            // Back at the very top: land on the attached state at once, no catch-up
            onLeaveBack: (self) => {
              self.getTween()?.progress(1);
              self.animation?.progress(0);
              promote(false);
            },
          },
          onUpdate: () => setFloating(tl.progress() > 0.999),
        });
        tl.fromTo(
          glass,
          { scaleX: fromScaleX, scaleY: fromScaleY, opacity: 0 },
          { scaleX: 1, scaleY: 1, opacity: 1, force3D: true },
          0
        );
        // At scroll 0 onLeaveBack never fires (start is 0), so a fast flick to the top
        // would let the scrub catch up visibly: land on the attached state at once
        const onTop = () => {
          if (window.scrollY > 0 || !tl.scrollTrigger) return;
          tl.scrollTrigger.getTween()?.progress(1);
          tl.progress(0);
          promote(false);
        };
        window.addEventListener('scroll', onTop, { passive: true });
        return () => {
          window.removeEventListener('scroll', onTop);
          bar.dataset.floating = 'true';
          gsap.set(glass, { clearProps: 'willChange' });
        };
      });
    },
    { scope: headerRootRef }
  );

  // Show / hide is shared with the Contact bar: one controller, one state
  useSyncedBar(headerBarRef, 'top', () => {
    const headerEl = headerRootRef.current;
    return mobileMenuOpenRef.current || (!!headerEl && headerEl.matches(':focus-within'));
  });

  // Hovering a desktop nav link draws its underline from the left
  const setUnderline = contextSafe((link: HTMLElement, on: boolean) => {
    const line = link.querySelector<HTMLElement>('[data-nav-underline]');
    if (!line) return;
    gsap.to(line, { scaleX: on ? 1 : 0, duration: d(DUR.fast), ease: EASE, overwrite: 'auto' });
  });

  // Slightly stronger glass once the page has scrolled; keyboard focus shows the bars
  useEffect(() => {
    let wasScrolled: boolean | null = null;
    const handleScroll = () => {
      const isScrolled = window.scrollY > 40;
      if (isScrolled !== wasScrolled) {
        wasScrolled = isScrolled;
        headerBarRef.current?.classList.toggle('header-liquid-glass--scrolled', isScrolled);
      }
    };
    const headerEl = headerRootRef.current;
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    headerEl?.addEventListener('focusin', showBars);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      headerEl?.removeEventListener('focusin', showBars);
    };
  }, []);

  const finishMenuClose = useCallback(() => {
    const { returnFocus, afterClose } = pendingCloseRef.current;
    mobileMenuOpenRef.current = false;
    showBars();
    setSheetVisible(false);
    onMenuOpenChangeRef.current?.(false);
    if (returnFocus) {
      menuButtonRef.current?.focus();
    }
    afterClose?.();
  }, []);

  const focusFirstMenuItem = useCallback(() => {
    menuDialogRef.current
      ?.querySelector<HTMLElement>('a[href], button:not([disabled])')
      ?.focus();
  }, []);

  // One menu timeline: played forward to open, reversed to close
  const getMenuTimeline = contextSafe((): gsap.core.Timeline | null => {
    if (menuTlRef.current) return menuTlRef.current;
    const sheetEl = menuDialogRef.current;
    if (!sheetEl) return null;
    const links = sheetEl.querySelectorAll<HTMLElement>('.mobile-menu-link');
    const dividers = sheetEl.querySelectorAll<HTMLElement>('.mobile-menu-divider');
    const footerBlock = sheetEl.querySelector<HTMLElement>('.mobile-menu-footer');

    const tl = gsap.timeline({
      paused: true,
      defaults: { ease: EASE },
      onComplete: focusFirstMenuItem,
      onReverseComplete: finishMenuClose,
    });
    // Sheet fades in with a slight scale from the top-right (where the Menu button is)
    tl.fromTo(
      sheetEl,
      { opacity: 0, scale: 0.96, transformOrigin: '100% 0%' },
      { opacity: 1, scale: 1, duration: DUR.base },
      0
    );
    // Menu / Close label crossfade and icon quarter turn
    if (menuLabelRef.current) tl.to(menuLabelRef.current, { opacity: 0, duration: DUR.fast }, 0);
    if (closeLabelRef.current) tl.to(closeLabelRef.current, { opacity: 1, duration: DUR.fast }, 0);
    if (menuIconRef.current) tl.fromTo(menuIconRef.current, { rotation: 0 }, { rotation: 90, duration: DUR.base }, 0);
    // Links rise 12px with a 40ms stagger; dividers draw left to right alongside
    tl.fromTo(links, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: DUR.base, stagger: 0.04 }, 0.05);
    tl.fromTo(dividers, { scaleX: 0 }, { scaleX: 1, duration: DUR.base, stagger: 0.04 }, 0.05);
    if (footerBlock) {
      tl.fromTo(footerBlock, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: DUR.base }, 0.15);
    }
    menuTlRef.current = tl;
    return tl;
  });

  const openMobileMenu = useCallback(() => {
    if (mobileMenuOpen) return;

    mobileMenuOpenRef.current = true;
    showBars();
    setMobileMenuOpen(true);
    setSheetVisible(true);
    onMenuOpenChange?.(true);

    // Wait one frame so the sheet is displayed before the timeline measures it
    requestAnimationFrame(() => {
      const tl = getMenuTimeline();
      if (!tl) return;
      if (prefersReducedMotion()) {
        tl.progress(1).pause();
        focusFirstMenuItem();
        return;
      }
      tl.timeScale(1).play();
    });
  }, [mobileMenuOpen, onMenuOpenChange]);

  const closeMobileMenu = useCallback(
    (options?: { returnFocus?: boolean; afterClose?: () => void }) => {
      if (!mobileMenuOpen) return;
      pendingCloseRef.current = {
        returnFocus: options?.returnFocus ?? true,
        afterClose: options?.afterClose,
      };

      setMobileMenuOpen(false);
      const tl = menuTlRef.current;

      if (!tl || prefersReducedMotion()) {
        tl?.progress(0).pause();
        finishMenuClose();
        return;
      }

      // Closing plays the same timeline backwards, twice as fast
      tl.timeScale(2).reverse();
    },
    [mobileMenuOpen, finishMenuClose]
  );

  const handleToggleMobileMenu = useCallback(() => {
    if (mobileMenuOpen) {
      closeMobileMenu({ returnFocus: true });
    } else {
      openMobileMenu();
    }
  }, [mobileMenuOpen, openMobileMenu, closeMobileMenu]);

  // Focus trap & Escape handler while mobile menu is open
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobileMenu({ returnFocus: true });
      } else if (e.key === 'Tab' && menuDialogRef.current) {
        const dialogFocusable = Array.from(
          menuDialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
        );
        const focusable = menuButtonRef.current
          ? [menuButtonRef.current, ...dialogFocusable]
          : dialogFocusable;
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen, closeMobileMenu]);

  const handleDesktopNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    if (e.detail > 0) {
      e.currentTarget.blur();
    }
    onNavigate(href);
  };

  const handleMobileNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    closeMobileMenu({
      returnFocus: false,
      afterClose: () => {
        onNavigate(href);
      },
    });
  };

  return (
    <header
      ref={headerRootRef}
      className="site-header fixed top-[12px] left-[12px] right-[12px] lg:left-[20px] lg:right-[20px] z-50 pointer-events-none"
    >
      {/* Floating Header Bar: stays above the mobile menu sheet (z-[60]) and never remounts */}
      <div
        ref={headerBarRef}
        data-floating="true"
        className="header-liquid-glass relative z-[60] pointer-events-auto max-w-[1200px] w-full mx-auto text-text-main font-body"
      >
        {/* Glass layer: scaled and faded by the scroll morph (transform + opacity only) */}
        <span ref={glassLayerRef} aria-hidden="true" className="header-glass-layer" />
        {/* Zone 1: Logo slot left (40px height, line-height 1, vertically centred with nav & CTA) */}
        <a
          href="#top"
          onClick={(e) => handleDesktopNavClick(e, '#top')}
          className="inline-flex items-center h-[44px] leading-none m-0 p-0 text-[14px] font-medium text-text-main shrink-0 overflow-visible"
          aria-label="Lamdec Roofings Home"
        >
          <LogoSlot variant="header" />
        </a>

        {/* Zone 2: Desktop nav links centred as one group with equal 28px gaps */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center justify-center gap-[28px] h-[40px] m-0 p-0 text-[14px] font-medium text-text-main font-body"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleDesktopNavClick(e, item.href)}
              onMouseEnter={(e) => setUnderline(e.currentTarget, true)}
              onMouseLeave={(e) => setUnderline(e.currentTarget, false)}
              className="h-[40px] inline-flex items-center justify-center leading-none m-0 p-0 text-[14px] font-medium text-brand-maroon hover:text-brand-maroon-dark transition-colors duration-150 whitespace-nowrap shrink-0 relative"
            >
              {item.label}
              <span
                aria-hidden="true"
                data-nav-underline
                className="absolute left-0 bottom-[8px] w-full h-[1.5px] bg-brand-maroon origin-left pointer-events-none"
                style={{ transform: 'scaleX(0)' }}
              />
            </a>
          ))}
        </nav>

        {/* Zone 3: Desktop "Get a Quote" button (40px height, Manrope 15px medium, --brand-maroon) + Mobile Menu/Close button (44px height, fixed min-width) */}
        <div className="inline-flex items-center justify-end m-0 p-0 shrink-0">
          <button
            type="button"
            onClick={(e) => onOpenQuote(e)}
            className="quote-cta-btn hidden lg:inline-flex items-center justify-center h-[44px] px-5 m-0 border-0 bg-brand-maroon hover:bg-brand-maroon-dark text-white font-body text-[15px] font-medium leading-none text-center rounded-full whitespace-nowrap shrink-0 cursor-pointer"
          >
            Get a Quote
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={handleToggleMobileMenu}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-fullscreen-menu"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="header-glass-round-btn lg:hidden h-[44px] min-w-[96px] px-4 m-0 inline-flex items-center justify-center gap-2 rounded-full text-text-main hover:border-brand-maroon font-body text-[14px] font-medium leading-none cursor-pointer whitespace-nowrap shrink-0"
          >
            {/* Crossfading Menu / Close label with fixed width so button never shifts */}
            <span className="relative inline-flex items-center justify-center w-[42px] h-[18px] leading-none">
              <span
                ref={menuLabelRef}
                aria-hidden={mobileMenuOpen}
                className="absolute inset-0 inline-flex items-center justify-center"
              >
                Menu
              </span>
              <span
                ref={closeLabelRef}
                aria-hidden={!mobileMenuOpen}
                className="absolute inset-0 inline-flex items-center justify-center"
                style={{ opacity: 0 }}
              >
                Close
              </span>
            </span>

            {/* Small icon that rotates 90 degrees over 0.3s */}
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              ref={menuIconRef}
              aria-hidden="true"
              className="shrink-0"
            >
              {mobileMenuOpen ? (
                <path
                  d="M3 3L11 11M11 3L3 11"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M2 4.5H12M2 9.5H12"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Full-Screen Glass Menu Sheet (always mounted in DOM so aria-controls is valid, shown when open/closing) */}
      <div
        id="mobile-fullscreen-menu"
        ref={menuDialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation menu"
        aria-hidden={!mobileMenuOpen}
        style={{ display: sheetVisible ? 'flex' : 'none' }}
        className="glass-mobile-sheet pointer-events-auto fixed inset-0 z-[55] flex-col justify-between pt-[calc(88px+env(safe-area-inset-top,0px))] pb-8 px-[20px] sm:px-8 overflow-y-auto overscroll-contain"
      >
        <nav aria-label="Mobile navigation" className="my-auto py-4 max-w-[1200px] w-full mx-auto">
          <ul className="space-y-2">
            {NAV_ITEMS.map((item, idx) => (
              <li key={item.href} className="relative pb-3">
                <a
                  href={item.href}
                  onClick={(e) => handleMobileNavClick(e, item.href)}
                  className="mobile-menu-link flex items-baseline justify-between py-2.5 text-[28px] font-display text-brand-maroon hover:text-brand-maroon-dark hover:underline decoration-brand-maroon underline-offset-4 transition-colors duration-300 ease-out"
                >
                  <span className="font-display">{item.label}</span>
                  <span className="text-[12px] font-body uppercase tracking-[0.14em] text-text-muted tabular-nums">
                    0{idx + 1}
                  </span>
                </a>
                {/* 1px stone divider under each link that draws from left to right (scaleX 0 to 1, 0.4s) */}
                <span
                  aria-hidden="true"
                  className="mobile-menu-divider block h-[1px] w-full bg-warm-stone origin-left"
                />
              </li>
            ))}
          </ul>
        </nav>

        <div className="mobile-menu-footer pt-6 border-t border-warm-stone flex flex-col gap-3 max-w-[1200px] w-full mx-auto">
          <button
            type="button"
            onClick={(e) => {
              onOpenQuote(e);
              closeMobileMenu({ returnFocus: false });
            }}
            className="quote-cta-btn w-full h-[48px] px-5 bg-brand-maroon hover:bg-brand-maroon-dark text-white font-body text-[15px] font-medium leading-none inline-flex items-center justify-center text-center rounded-full shadow-[0_8px_32px_rgba(43,39,36,0.10)] cursor-pointer"
          >
            Get a Quote
          </button>
          <a
            href="tel:+917306156061"
            aria-label="Call Lamdec Roofings on +91 73061 56061"
            className="w-full min-h-[48px] h-[48px] flex items-center justify-center text-[16px] font-display text-brand-maroon hover:text-brand-maroon-dark no-underline hover:underline decoration-brand-maroon underline-offset-4 transition-colors duration-300 ease-out pointer-events-auto select-text"
          >
            Call +91 73061 56061
          </a>
        </div>
      </div>
    </header>
  );
};
