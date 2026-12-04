import React, { useState, useEffect, useRef, useCallback } from 'react';
import { gsap, ScrollTrigger, useGSAP, DUR, EASE, STAGGER, MQ, d, prefersReducedMotion } from '../animation/gsap';
import { LogoSlot } from './LogoSlot';
import { useLiquidGlass } from '../animation/liquidGlass';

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
  const headerBgRef = useRef<HTMLSpanElement>(null);
  // Liquid Glass on the bar's background layer (refraction on Chromium, frosted blur elsewhere)
  useLiquidGlass([[headerBgRef, { id: 'lg-header', scale: -30 }]]);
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
  const lastScrollYRef = useRef<number>(0);
  const accumulatedDeltaRef = useRef<number>(0);
  const isHiddenRef = useRef<boolean>(false);
  const mobileMenuOpenRef = useRef<boolean>(false);
  const servicesTopRef = useRef<number>(Number.POSITIVE_INFINITY);

  const { contextSafe } = useGSAP({ scope: headerRootRef });

  // Attached -> floating: at the very top the bar's glass layer spans the full width
  // and reaches the top edge, clear and square, so the bar reads as part of the hero.
  // Scrolling the first ~160px condenses it into the floating pill (scrub 0.6, the
  // same feel as the hero squeeze). Only the background layer moves: transform,
  // opacity and corner radius. Reduced motion keeps the floating pill throughout.
  useGSAP(
    () => {
      const bar = headerBarRef.current;
      const bg = headerBgRef.current;
      if (!bar || !bg) return;

      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        // Untransformed top of the bar (header hide/show may be moving it)
        const barTop = () => bar.getBoundingClientRect().top - (Number(gsap.getProperty(bar, 'y')) || 0);
        const fullScaleX = () => document.documentElement.clientWidth / (bar.offsetWidth || 1);
        const fullScaleY = () => (bar.offsetHeight + Math.max(0, barTop())) / (bar.offsetHeight || 1);

        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              start: 0,
              end: 160,
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          })
          .fromTo(
            bg,
            { scaleX: fullScaleX, scaleY: fullScaleY, borderRadius: 0 },
            { scaleX: 1, scaleY: 1, borderRadius: 28, duration: 1 },
            0
          )
          .fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0);

        // While the hero squeezes, the whole bar rides on it: same scale, around the
        // same origin, so the pill always sits inside the shrinking hero instead of
        // sticking out over the dark backdrop. As the white section slides up under
        // the bar it eases back to full size. Read every frame from the hero's own
        // (scrub-smoothed) scale; transform only.
        const header = headerRootRef.current;
        const inner = document.querySelector<HTMLElement>('.squeeze-inner');
        const pin = document.querySelector<HTMLElement>('.squeeze-pin');
        const card = document.querySelector<HTMLElement>('.squeeze-scope > :last-child');
        if (!header || !inner || !pin || !card) return;

        let headerBox = header.getBoundingClientRect();
        let cardDocTop = card.getBoundingClientRect().top + window.scrollY;
        let atRest = true;
        const measure = () => {
          gsap.set(header, { clearProps: 'transform' });
          atRest = true;
          headerBox = header.getBoundingClientRect();
          cardDocTop = card.getBoundingClientRect().top + window.scrollY;
        };

        const follow = () => {
          const heroScale = Number(gsap.getProperty(inner, 'scale')) || 1;
          let k = 1;
          if (heroScale < 0.9999 && !mobileMenuOpenRef.current) {
            const barBottom = headerBox.top + bar.offsetHeight;
            const cardTop = cardDocTop - window.scrollY;
            // 0 while the hero is under the bar, 1 once the card has covered it
            const covered = gsap.utils.clamp(0, 1, (2 * barBottom - cardTop) / barBottom);
            k = heroScale + (1 - heroScale) * covered;
          }
          if (k > 0.9999) {
            if (!atRest) {
              gsap.set(header, { clearProps: 'transform' });
              atRest = true;
            }
            return;
          }
          const pinBox = pin.getBoundingClientRect();
          const originX = pinBox.left + pinBox.width / 2;
          const originY =
            pinBox.top + Math.max(pin.offsetHeight / 2, pin.offsetHeight - window.innerHeight / 2);
          gsap.set(header, {
            scale: k,
            transformOrigin: `${originX - headerBox.left}px ${originY - headerBox.top}px`,
            force3D: true,
          });
          atRest = false;
        };

        gsap.ticker.add(follow);
        ScrollTrigger.addEventListener('refreshInit', measure);
        ScrollTrigger.addEventListener('refresh', measure);
        return () => {
          gsap.ticker.remove(follow);
          ScrollTrigger.removeEventListener('refreshInit', measure);
          ScrollTrigger.removeEventListener('refresh', measure);
          gsap.set(header, { clearProps: 'transform' });
        };
      });
    },
    { scope: headerRootRef }
  );

  // Header bar slides up out of view (and back) with a GSAP tween
  const setHeaderHidden = useCallback(
    contextSafe((nextHidden: boolean) => {
      if (isHiddenRef.current === nextHidden) return;
      isHiddenRef.current = nextHidden;
      const bar = headerBarRef.current;
      if (!bar) return;
      headerRootRef.current?.setAttribute('data-header-hidden', nextHidden ? 'true' : 'false');
      const reduced = prefersReducedMotion();
      gsap.to(bar, {
        y: nextHidden && !reduced ? -(bar.offsetHeight + bar.getBoundingClientRect().top + 16) : 0,
        scale: nextHidden && !reduced ? 0.985 : 1,
        opacity: nextHidden ? 0 : 1,
        pointerEvents: nextHidden ? 'none' : 'auto',
        duration: reduced ? 0.2 : DUR.slow,
        ease: EASE,
        overwrite: 'auto',
      });
    }),
    []
  );

  // Hovering a desktop nav link draws its underline from the left
  const setUnderline = contextSafe((link: HTMLElement, on: boolean) => {
    const line = link.querySelector<HTMLElement>('[data-nav-underline]');
    if (!line) return;
    gsap.to(line, { scaleX: on ? 1 : 0, duration: d(DUR.fast), ease: EASE, overwrite: 'auto' });
  });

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

  const finishMenuClose = useCallback(() => {
    const { returnFocus, afterClose } = pendingCloseRef.current;
    mobileMenuOpenRef.current = false;
    lastScrollYRef.current = Math.max(0, window.scrollY);
    accumulatedDeltaRef.current = 0;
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
    // Links rise 12px with a 60ms stagger; dividers draw left to right alongside
    tl.fromTo(links, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: DUR.slow, stagger: STAGGER }, 0.1);
    tl.fromTo(dividers, { scaleX: 0 }, { scaleX: 1, duration: DUR.slow, stagger: STAGGER }, 0.1);
    if (footerBlock) {
      tl.fromTo(footerBlock, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: DUR.base }, 0.25);
    }
    menuTlRef.current = tl;
    return tl;
  });

  const openMobileMenu = useCallback(() => {
    if (mobileMenuOpen) return;

    mobileMenuOpenRef.current = true;
    accumulatedDeltaRef.current = 0;
    setHeaderHidden(false);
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
        className="header-liquid-glass relative z-[60] pointer-events-auto max-w-[1200px] w-full mx-auto text-[#2B2724] font-body"
      >
        {/* Glass background layer: morphs from attached (full width) to the floating pill on scroll */}
        <span ref={headerBgRef} aria-hidden="true" className="header-bar-bg" />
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
              onMouseEnter={(e) => setUnderline(e.currentTarget, true)}
              onMouseLeave={(e) => setUnderline(e.currentTarget, false)}
              className="h-[40px] inline-flex items-center justify-center leading-none m-0 p-0 text-[14px] font-medium text-[#99193A] hover:text-[#7D142F] transition-colors duration-150 whitespace-nowrap shrink-0 relative"
            >
              {item.label}
              <span
                aria-hidden="true"
                data-nav-underline
                className="absolute left-0 bottom-[8px] w-full h-[1.5px] bg-[#99193A] origin-left pointer-events-none"
                style={{ transform: 'scaleX(0)' }}
              />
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
