import React, { useState, useEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import { DUR, EASE, REVEAL_STAGGER } from '../utils/motion';
import { LogoSlot } from './LogoSlot';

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
  const menuDialogRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const isAnimatingRef = useRef<boolean>(false);
  const lastScrollYRef = useRef<number>(0);
  const accumulatedDeltaRef = useRef<number>(0);
  const isHiddenRef = useRef<boolean>(false);
  const mobileMenuOpenRef = useRef<boolean>(false);
  const servicesTopRef = useRef<number>(Number.POSITIVE_INFINITY);

  const setHeaderHidden = useCallback((nextHidden: boolean) => {
    if (isHiddenRef.current === nextHidden) return;
    isHiddenRef.current = nextHidden;
    headerRootRef.current?.setAttribute('data-header-hidden', nextHidden ? 'true' : 'false');
  }, []);

  useEffect(() => {
    let wasScrolled: boolean | null = null;
    let isDisposed = false;
    lastScrollYRef.current = Math.max(0, window.scrollY);
    headerRootRef.current?.setAttribute('data-header-hidden', 'false');

    let maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const syncLayoutMetrics = () => {
      const servicesEl = document.getElementById('services');
      if (servicesEl) {
        servicesTopRef.current = servicesEl.getBoundingClientRect().top + window.scrollY;
      }
      maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    };

    const handleScroll = () => {
      const currentScrollY = Math.max(0, window.scrollY);
      const delta = currentScrollY - lastScrollYRef.current;
      lastScrollYRef.current = currentScrollY;

      const isScrolled = currentScrollY > 40;
      if (isScrolled !== wasScrolled) {
        wasScrolled = isScrolled;
        headerBarRef.current?.classList.toggle('header-liquid-glass--scrolled', isScrolled);
      }

      const headerEl = headerRootRef.current;
      if (mobileMenuOpenRef.current || (headerEl && headerEl.matches(':focus-within'))) {
        accumulatedDeltaRef.current = 0;
        setHeaderHidden(false);
        return;
      }

      if (currentScrollY < servicesTopRef.current) {
        accumulatedDeltaRef.current = 0;
        setHeaderHidden(false);
        return;
      }

      if (currentScrollY >= maxScrollY - 2) {
        accumulatedDeltaRef.current = 0;
        setHeaderHidden(false);
        return;
      }

      if (delta === 0) return;

      if (
        (delta > 0 && accumulatedDeltaRef.current < 0) ||
        (delta < 0 && accumulatedDeltaRef.current > 0)
      ) {
        accumulatedDeltaRef.current = 0;
      }

      accumulatedDeltaRef.current += delta;

      if (accumulatedDeltaRef.current >= 28) {
        accumulatedDeltaRef.current = 28;
        setHeaderHidden(true);
      } else if (accumulatedDeltaRef.current <= -14) {
        accumulatedDeltaRef.current = -14;
        setHeaderHidden(false);
      }
    };

    const handleFocusIn = () => {
      accumulatedDeltaRef.current = 0;
      setHeaderHidden(false);
    };

    const headerEl = headerRootRef.current;
    let metricsRafId = 0;
    const scheduleMetricsSync = () => {
      if (metricsRafId || isDisposed) return;
      metricsRafId = window.requestAnimationFrame(() => {
        metricsRafId = 0;
        if (!isDisposed) {
          syncLayoutMetrics();
        }
      });
    };

    syncLayoutMetrics();
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', scheduleMetricsSync, { passive: true });
    headerEl?.addEventListener('focusin', handleFocusIn);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleMetricsSync)
        : null;
    resizeObserver?.observe(document.documentElement);

    if (document.fonts?.ready) {
      document.fonts.ready.then(scheduleMetricsSync);
    }

    return () => {
      isDisposed = true;
      if (metricsRafId) window.cancelAnimationFrame(metricsRafId);
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', scheduleMetricsSync);
      headerEl?.removeEventListener('focusin', handleFocusIn);
    };
  }, [setHeaderHidden]);

  const openMobileMenu = useCallback(() => {
    if (isAnimatingRef.current || mobileMenuOpen) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    mobileMenuOpenRef.current = true;
    accumulatedDeltaRef.current = 0;
    setHeaderHidden(false);
    setMobileMenuOpen(true);
    setSheetVisible(true);
    onMenuOpenChange?.(true);

    requestAnimationFrame(() => {
      const sheetEl = menuDialogRef.current;
      if (!sheetEl) return;

      const links = sheetEl.querySelectorAll<HTMLElement>('.mobile-menu-link');
      const dividers = sheetEl.querySelectorAll<HTMLElement>('.mobile-menu-divider');
      const footerBlock = sheetEl.querySelector<HTMLElement>('.mobile-menu-footer');

      gsap.killTweensOf(sheetEl);
      gsap.killTweensOf(links);
      gsap.killTweensOf(dividers);
      if (footerBlock) gsap.killTweensOf(footerBlock);

      if (prefersReducedMotion) {
        gsap.set(sheetEl, { opacity: 1, y: 0, scale: 1 });
        gsap.set(links, { opacity: 1, y: 0 });
        gsap.set(dividers, { scaleX: 1 });
        if (footerBlock) gsap.set(footerBlock, { opacity: 1, y: 0 });
        const firstLink = sheetEl.querySelector<HTMLElement>('a[href], button:not([disabled])');
        firstLink?.focus();
        return;
      }

      isAnimatingRef.current = true;

      // Sheet fades in with a slight scale from the top-right (where the Menu button is)
      gsap.fromTo(
        sheetEl,
        { opacity: 0, scale: 0.96, transformOrigin: '100% 0%' },
        {
          opacity: 1,
          scale: 1,
          duration: DUR.base,
          ease: EASE,
          clearProps: 'transform',
        }
      );

      // Links rise 12px and fade in with a 60ms stagger, starting just after the sheet
      gsap.fromTo(
        links,
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: DUR.slow,
          stagger: REVEAL_STAGGER,
          delay: 0.1,
          ease: EASE,
        }
      );

      // Thin 1px stone divider under each link draws from left to right (scaleX 0 to 1, 0.4s)
      gsap.fromTo(
        dividers,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: DUR.slow,
          stagger: REVEAL_STAGGER,
          delay: 0.1,
          ease: EASE,
          onComplete: () => {
            isAnimatingRef.current = false;
            const firstLink = sheetEl.querySelector<HTMLElement>('a[href], button:not([disabled])');
            firstLink?.focus();
          },
        }
      );

      if (footerBlock) {
        gsap.fromTo(
          footerBlock,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: DUR.base,
            delay: 0.25,
            ease: EASE,
          }
        );
      }
    });
  }, [mobileMenuOpen, onMenuOpenChange]);

  const closeMobileMenu = useCallback(
    (options?: { returnFocus?: boolean; afterClose?: () => void }) => {
      if (!mobileMenuOpen) return;
      const returnFocus = options?.returnFocus ?? true;
      const afterClose = options?.afterClose;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      setMobileMenuOpen(false);
      const sheetEl = menuDialogRef.current;

      if (prefersReducedMotion || !sheetEl) {
        isAnimatingRef.current = false;
        mobileMenuOpenRef.current = false;
        lastScrollYRef.current = Math.max(0, window.scrollY);
        accumulatedDeltaRef.current = 0;
        setSheetVisible(false);
        onMenuOpenChange?.(false);
        if (returnFocus) {
          menuButtonRef.current?.focus();
        }
        afterClose?.();
        return;
      }

      isAnimatingRef.current = true;
      const links = sheetEl.querySelectorAll<HTMLElement>('.mobile-menu-link');
      const dividers = sheetEl.querySelectorAll<HTMLElement>('.mobile-menu-divider');
      const footerBlock = sheetEl.querySelector<HTMLElement>('.mobile-menu-footer');

      gsap.killTweensOf(sheetEl);
      gsap.killTweensOf(links);
      gsap.killTweensOf(dividers);
      if (footerBlock) gsap.killTweensOf(footerBlock);

      // 1. Links fade out together
      gsap.to(links, {
        opacity: 0,
        duration: DUR.fast,
        ease: EASE,
      });
      if (footerBlock) {
        gsap.to(footerBlock, {
          opacity: 0,
          duration: DUR.fast,
          ease: EASE,
        });
      }

      // 2. Sheet fades and scales back toward the top-right
      gsap.to(sheetEl, {
        opacity: 0,
        scale: 0.96,
        transformOrigin: '100% 0%',
        duration: DUR.base,
        delay: 0.1,
        ease: EASE,
        onComplete: () => {
          isAnimatingRef.current = false;
          mobileMenuOpenRef.current = false;
          lastScrollYRef.current = Math.max(0, window.scrollY);
          accumulatedDeltaRef.current = 0;
          setSheetVisible(false);
          onMenuOpenChange?.(false);
          if (returnFocus) {
            menuButtonRef.current?.focus();
          }
          afterClose?.();
        },
      });
    },
    [mobileMenuOpen, onMenuOpenChange]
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
        className="header-liquid-glass relative z-[60] pointer-events-auto max-w-[1200px] w-full mx-auto text-[#2B2724] font-body"
      >
        {/* Zone 1: Logo slot left (40px height, line-height 1, vertically centred with nav & CTA) */}
        <a
          href="#top"
          onClick={(e) => handleDesktopNavClick(e, '#top')}
          className="inline-flex items-center h-[40px] leading-none m-0 p-0 text-[14px] font-medium text-[#2B2724] shrink-0 overflow-visible"
          aria-label="Lamdec Roofings Home"
        >
          <LogoSlot variant="header" />
        </a>

        {/* Zone 2: Desktop nav links centred as one group with equal 28px gaps */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center justify-center gap-[28px] h-[40px] m-0 p-0 text-[14px] font-medium text-[#2B2724] font-body"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleDesktopNavClick(e, item.href)}
              className="h-[40px] inline-flex items-center justify-center leading-none m-0 p-0 text-[14px] font-medium text-[#99193A] hover:text-[#7D142F] transition-colors duration-150 whitespace-nowrap shrink-0 relative after:content-[''] after:absolute after:left-0 after:bottom-[8px] after:w-0 after:h-[1.5px] after:bg-[#99193A] hover:after:w-full after:transition-[width] after:duration-150"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Desktop "Get a Quote" button (40px height, Manrope 15px medium, #99193A) + Mobile Menu/Close button (44px height, fixed min-width) */}
        <div className="inline-flex items-center justify-end m-0 p-0 shrink-0">
          <button
            type="button"
            onClick={(e) => onOpenQuote(e)}
            className="quote-cta-btn hidden lg:inline-flex items-center justify-center h-[40px] px-5 m-0 border-0 bg-[#99193A] hover:bg-[#7D142F] text-[#FFFFFF] font-body text-[15px] font-medium leading-none text-center rounded-full whitespace-nowrap shrink-0 cursor-pointer"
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
            className="header-glass-round-btn lg:hidden h-[44px] min-w-[96px] px-4 m-0 inline-flex items-center justify-center gap-2 rounded-full text-[#2B2724] hover:border-[#99193A] font-body text-[14px] font-medium leading-none cursor-pointer whitespace-nowrap shrink-0"
          >
            {/* Crossfading Menu / Close label with fixed width so button never shifts */}
            <span className="relative inline-flex items-center justify-center w-[42px] h-[18px] leading-none">
              <span
                aria-hidden={mobileMenuOpen}
                className={`absolute inset-0 inline-flex items-center justify-center transition-opacity duration-150 ease-out motion-reduce:transition-none ${
                  mobileMenuOpen ? 'opacity-0' : 'opacity-100'
                }`}
              >
                Menu
              </span>
              <span
                aria-hidden={!mobileMenuOpen}
                className={`absolute inset-0 inline-flex items-center justify-center transition-opacity duration-150 ease-out motion-reduce:transition-none ${
                  mobileMenuOpen ? 'opacity-100' : 'opacity-0'
                }`}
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
              aria-hidden="true"
              className={`shrink-0 transition-transform duration-250 ease-out motion-reduce:transition-none ${
                mobileMenuOpen ? 'rotate-90' : 'rotate-0'
              }`}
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
        data-lenis-prevent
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
                  className="mobile-menu-link flex items-baseline justify-between py-2.5 text-[28px] font-display text-[#99193A] hover:text-[#7D142F] hover:underline decoration-[#99193A] underline-offset-4 transition-colors duration-250 ease-out"
                >
                  <span className="font-display">{item.label}</span>
                  <span className="text-[12px] font-body uppercase tracking-[0.14em] text-[#57504B] tabular-nums">
                    0{idx + 1}
                  </span>
                </a>
                {/* 1px stone divider under each link that draws from left to right (scaleX 0 to 1, 0.4s) */}
                <span
                  aria-hidden="true"
                  className="mobile-menu-divider block h-[1px] w-full bg-[#D9D2C5] origin-left"
                />
              </li>
            ))}
          </ul>
        </nav>

        <div className="mobile-menu-footer pt-6 border-t border-[#D9D2C5] flex flex-col gap-3 max-w-[1200px] w-full mx-auto">
          <button
            type="button"
            onClick={(e) => {
              onOpenQuote(e);
              closeMobileMenu({ returnFocus: false });
            }}
            className="quote-cta-btn w-full h-[48px] px-5 bg-[#99193A] hover:bg-[#7D142F] text-[#FFFFFF] font-body text-[15px] font-medium leading-none inline-flex items-center justify-center text-center rounded-full shadow-[0_8px_32px_rgba(43,39,36,0.10)] cursor-pointer"
          >
            Get a Quote
          </button>
          <a
            href="tel:+917306156061"
            aria-label="Call Lamdec Roofings on +91 73061 56061"
            className="w-full min-h-[48px] h-[48px] flex items-center justify-center text-[16px] font-display text-[#99193A] hover:text-[#7D142F] no-underline hover:underline decoration-[#99193A] underline-offset-4 transition-colors duration-250 ease-out pointer-events-auto select-text"
          >
            Call +91 73061 56061
          </a>
        </div>
      </div>
    </header>
  );
};
