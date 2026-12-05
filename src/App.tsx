/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, Suspense } from 'react';
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion, d, DUR, EASE, STEP_SHIFT } from './animation/gsap';
import { useReveals } from './animation/useReveals';
import { useInteractionFeedback } from './animation/useInteractionFeedback';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HeroSqueeze } from './components/HeroSqueeze';
import { ServicesSection } from './components/ServicesSection';
import { Footer } from './components/Footer';
import { StickyContactSheet } from './components/StickyContactSheet';

// Below-the-fold sections, the inline quote form and the map load in their own
// chunks, so the first paint only needs the header, hero and services
const MaterialsSection = React.lazy(() =>
  import('./components/MaterialsSection').then((m) => ({ default: m.MaterialsSection }))
);
const HowWeWorkSection = React.lazy(() =>
  import('./components/HowWeWorkSection').then((m) => ({ default: m.HowWeWorkSection }))
);
const GallerySection = React.lazy(() =>
  import('./components/GallerySection').then((m) => ({ default: m.GallerySection }))
);
const InlineQuoteSection = React.lazy(() =>
  import('./components/InlineQuoteSection').then((m) => ({ default: m.InlineQuoteSection }))
);
const LocationsSection = React.lazy(() =>
  import('./components/LocationsSection').then((m) => ({ default: m.LocationsSection }))
);

/** Mounts once every lazy section in its Suspense boundary has rendered */
const MountSignal: React.FC<{ onMount: () => void }> = ({ onMount }) => {
  useLayoutEffect(() => {
    onMount();
  }, [onMount]);
  return null;
};

const loadQuoteWizardModal = () => import('./components/QuoteWizardModal');
const QuoteWizardModal = React.lazy(() =>
  loadQuoteWizardModal().then((mod) => ({ default: mod.QuoteWizardModal }))
);
import {
  QuoteFormData,
  PropertyType,
  RoofType,
  MaterialInterest,
  QUICK_AREA_RANGES,
  validateArea,
  validatePincode,
  validateName,
  buildWhatsAppQuoteUrl,
  formatQuoteWhatsAppMessage,
} from './utils/quoteLogic';
import { initPostLoadImagePreloader, unlockSectionForPreload } from './utils/imagePreloader';

gsap.config({ force3D: true });
ScrollTrigger.config({ ignoreMobileResize: true });


export default function App() {
  const [quoteWizardOpen, setQuoteWizardOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('autostart') === '1' || window.location.hash === '#quote-wizard';
    }
    return false;
  });
  const [hasLoadedQuoteModal, setHasLoadedQuoteModal] = useState<boolean>(quoteWizardOpen);

  const [contactSheetOpen, setContactSheetOpen] = useState<boolean>(false);

  // Site-wide GSAP: once-only batched reveals and button press/hover feedback
  const [belowFoldReady, setBelowFoldReady] = useState(false);
  const handleBelowFoldMounted = useCallback(() => setBelowFoldReady(true), []);
  useReveals(belowFoldReady);
  // The page just grew: recompute every ScrollTrigger position
  useEffect(() => {
    if (belowFoldReady) ScrollTrigger.refresh();
  }, [belowFoldReady]);
  useInteractionFeedback();
  const quoteSectionRef = useRef<HTMLElement>(null);
  const [privacyHighlighted, setPrivacyHighlighted] = useState<boolean>(false);
  const quoteTriggerRef = useRef<HTMLElement | null>(null);
  const isQuoteAnimatingRef = useRef<boolean>(false);
  const mobileMenuOpenRef = useRef<boolean>(false);
  const quoteWizardOpenRef = useRef<boolean>(quoteWizardOpen);

  // Inline quote step, reported by InlineQuoteSection (mobile full-screen scroll lock)
  const [inlineStep, setInlineStep] = useState<number>(1);

  const blurActiveElement = useCallback(() => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);


  useEffect(() => {
    const stopPreloader = initPostLoadImagePreloader();
    let idleTimerId = 0;
    let idleHandle = 0;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const prefetchModal = () => {
      void loadQuoteWizardModal();
    };
    if (typeof win.requestIdleCallback === 'function') {
      idleHandle = win.requestIdleCallback(prefetchModal, { timeout: 1500 });
    } else {
      idleTimerId = window.setTimeout(prefetchModal, 800);
    }
    return () => {
      stopPreloader();
      if (idleHandle) win.cancelIdleCallback?.(idleHandle);
      if (idleTimerId) window.clearTimeout(idleTimerId);
    };
  }, []);

  // Native scrolling: refresh ScrollTrigger positions once web fonts have loaded
  useEffect(() => {
    let isDisposed = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!isDisposed) {
          ScrollTrigger.refresh();
        }
      });
    }
    return () => {
      isDisposed = true;
    };
  }, []);

  const handleNavigate = useCallback((targetSelector: string) => {
    const targetEl = document.querySelector<HTMLElement>(targetSelector);
    if (!targetEl) return;

    unlockSectionForPreload(targetEl);

    const top = targetEl.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, []);

  const syncScrollLock = useCallback(() => {
    const isInlineMobileFullscreen =
      typeof window !== 'undefined' && window.innerWidth < 640 && inlineStep >= 2;
    const shouldLock =
      mobileMenuOpenRef.current || quoteWizardOpenRef.current || isInlineMobileFullscreen;
    if (typeof document !== 'undefined') {
      document.body.style.overflow = shouldLock ? 'hidden' : '';
    }
  }, [inlineStep]);

  useEffect(() => {
    quoteWizardOpenRef.current = quoteWizardOpen;
    syncScrollLock();
  }, [quoteWizardOpen, inlineStep, syncScrollLock]);

  useEffect(() => {
    if (inlineStep < 2) return;
    const handleResize = () => syncScrollLock();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [inlineStep, syncScrollLock]);

  const handleMenuOpenChange = useCallback(
    (isOpen: boolean) => {
      mobileMenuOpenRef.current = isOpen;
      syncScrollLock();
    },
    [syncScrollLock]
  );

  const handleOpenQuote = useCallback((e?: React.MouseEvent<HTMLElement>) => {
    if (isQuoteAnimatingRef.current || quoteWizardOpenRef.current) return;
    const triggerEl =
      (e?.currentTarget as HTMLElement | undefined) ??
      (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    quoteTriggerRef.current = triggerEl;
    quoteWizardOpenRef.current = true;
    setHasLoadedQuoteModal(true);
    setQuoteWizardOpen(true);
  }, []);

  const handleCloseQuote = useCallback(() => {
    quoteWizardOpenRef.current = false;
    setQuoteWizardOpen(false);
  }, []);

  const handleQuoteAnimationStateChange = useCallback((animating: boolean) => {
    isQuoteAnimatingRef.current = animating;
  }, []);

  const handleOpenPrivacy = useCallback(() => {
    setPrivacyHighlighted(true);
    setTimeout(() => {
      handleNavigate('#privacy');
    }, 50);
  }, [handleNavigate]);



  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#2B2724]">
      {/* Accessible Skip Link */}
      <a
        href="#main-content"
        className="skip-link"
      >
        Skip to main content
      </a>

      {/* Minimal Header */}
      <Header
        onNavigate={handleNavigate}
        onOpenQuote={handleOpenQuote}
        onMenuOpenChange={handleMenuOpenChange}
      />

      <main id="main-content" className="flex-grow">
        {/* SECTION 1: HERO */}
        <HeroSqueeze
          hero={
            <Hero
              onOpenQuote={handleOpenQuote}
              onOpenContactSheet={() => setContactSheetOpen(true)}
            />
          }
        >
            {/* SECTION 2: SERVICES */}
            <ServicesSection />
        </HeroSqueeze>

            {/* SECTIONS 3-7 load in their own chunks; until then a screen-tall
                placeholder keeps the footer below the fold */}
            <Suspense fallback={<div aria-hidden="true" style={{ minHeight: '100vh' }} />}>
            {/* SECTION 3: MATERIALS */}
            <MaterialsSection />

            {/* SECTION 4: HOW WE WORK */}
            <HowWeWorkSection />

            {/* SECTION 5: OUR WORK (GALLERY) */}
            <GallerySection />

            {/* SECTION 6: INLINE QUOTE WIZARD SECTION (05) */}
            <InlineQuoteSection
              onStepChange={setInlineStep}
              onOpenPrivacy={handleOpenPrivacy}
              quoteWizardOpenRef={quoteWizardOpenRef}
            />

            {/* SECTION 7: LOCATIONS (06) */}
            <LocationsSection />
            <MountSignal onMount={handleBelowFoldMounted} />
            </Suspense>
      </main>

      {/* SECTION 8: FOOTER */}
      <Footer
        onOpenQuote={handleOpenQuote}
        onNavigatePrivacy={handleOpenPrivacy}
        privacyOpen={privacyHighlighted}
        onTogglePrivacy={() => setPrivacyHighlighted((prev) => !prev)}
      />

      {/* QUOTE WIZARD MODAL / SHEET */}
      {hasLoadedQuoteModal && (
        <Suspense fallback={null}>
          <QuoteWizardModal
            isOpen={quoteWizardOpen}
            onClose={handleCloseQuote}
            onOpenPrivacy={handleOpenPrivacy}
            triggerRef={quoteTriggerRef}
            onAnimationStateChange={handleQuoteAnimationStateChange}
          />
        </Suspense>
      )}

      {/* PERSISTENT STICKY CALL / WHATSAPP ACTION */}
      <StickyContactSheet
        isOpen={contactSheetOpen}
        onToggle={() => setContactSheetOpen((prev) => !prev)}
        onClose={() => setContactSheetOpen(false)}
      />
    </div>
  );
}
