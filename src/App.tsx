/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ScrollSqueeze } from './components/ScrollSqueeze';
import { ServicesSection } from './components/ServicesSection';
import { MaterialsSection } from './components/MaterialsSection';
import { HowWeWorkSection } from './components/HowWeWorkSection';
import { GallerySection } from './components/GallerySection';
import { LocationsSection } from './components/LocationsSection';
import { Footer } from './components/Footer';
import { StickyContactSheet } from './components/StickyContactSheet';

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

gsap.registerPlugin(ScrollTrigger);
gsap.config({ force3D: true });
ScrollTrigger.config({ ignoreMobileResize: true });

const INLINE_PROPERTY_OPTIONS: PropertyType[] = ['House', 'Commercial', 'Industrial'];
const INLINE_ROOF_OPTIONS: RoofType[] = ['Sloped', 'Flat', 'Not sure'];
const INLINE_MATERIAL_OPTIONS: MaterialInterest[] = ['Shingles', 'Stone-coated', 'Need guidance'];
const INLINE_TOTAL_STEPS = 7;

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
  const [privacyHighlighted, setPrivacyHighlighted] = useState<boolean>(false);
  const lenisRef = useRef<Lenis | null>(null);
  const quoteTriggerRef = useRef<HTMLElement | null>(null);
  const isQuoteAnimatingRef = useRef<boolean>(false);
  const mobileMenuOpenRef = useRef<boolean>(false);
  const quoteWizardOpenRef = useRef<boolean>(quoteWizardOpen);

  // Inline Quote Section state (kept in memory only)
  const [inlineStep, setInlineStep] = useState<number>(1);
  const [inlineFormData, setInlineFormData] = useState<QuoteFormData>({
    property: '',
    roof: '',
    material: '',
    area: '',
    pincode: '',
    name: '',
  });
  const [inlineError, setInlineError] = useState<string>('');
  const [inlineCurrentStepSelection, setInlineCurrentStepSelection] = useState<string | null>(null);
  const [inlineHoverReady, setInlineHoverReady] = useState<boolean>(false);
  const [slidePhase, setSlidePhase] = useState<'idle' | 'enter-forward' | 'enter-back'>('idle');
  const inlineStepHeadingRef = useRef<HTMLHeadingElement>(null);
  const inlineStepBodyRef = useRef<HTMLDivElement>(null);
  const hasInteractedInlineRef = useRef<boolean>(false);
  const inlineLastPointerPosRef = useRef<{ x: number; y: number } | null>(null);

  const blurActiveElement = useCallback(() => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const goToInlineStep = useCallback(
    (nextStep: number, direction: 'forward' | 'back' = 'forward') => {
      hasInteractedInlineRef.current = true;
      blurActiveElement();
      setInlineCurrentStepSelection(null);
      setInlineHoverReady(false);
      setInlineError('');
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!prefersReducedMotion) {
        setSlidePhase(direction === 'forward' ? 'enter-forward' : 'enter-back');
      }
      setInlineStep(nextStep);
      if (inlineStepBodyRef.current) {
        inlineStepBodyRef.current.scrollTop = 0;
      }
    },
    [blurActiveElement]
  );

  useEffect(() => {
    if (slidePhase === 'idle') return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setSlidePhase('idle');
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [slidePhase, inlineStep]);

  useEffect(() => {
    if (inlineStepBodyRef.current) {
      inlineStepBodyRef.current.scrollTop = 0;
    }
    if (!hasInteractedInlineRef.current) return;
    blurActiveElement();
    const timer = window.setTimeout(() => {
      inlineStepHeadingRef.current?.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(timer);
  }, [inlineStep, blurActiveElement]);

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

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let isDisposed = false;

    // Refresh ScrollTrigger after web fonts finish loading
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!isDisposed) {
          ScrollTrigger.refresh();
        }
      });
    }

    // Disable Lenis entirely when prefers-reduced-motion is set
    if (prefersReducedMotion) {
      return () => {
        isDisposed = true;
      };
    }

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
    });

    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    return () => {
      isDisposed = true;
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const handleNavigate = useCallback((targetSelector: string) => {
    const targetEl = document.querySelector<HTMLElement>(targetSelector);
    if (!targetEl) return;

    unlockSectionForPreload(targetEl);

    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetEl, { offset: -72 });
    } else {
      const top = targetEl.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }, []);

  const syncScrollAndLenisLock = useCallback(() => {
    const isInlineMobileFullscreen =
      typeof window !== 'undefined' && window.innerWidth < 640 && inlineStep >= 2;
    const shouldLock =
      mobileMenuOpenRef.current || quoteWizardOpenRef.current || isInlineMobileFullscreen;
    if (typeof document !== 'undefined') {
      document.body.style.overflow = shouldLock ? 'hidden' : '';
    }
    if (shouldLock) {
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
  }, [inlineStep]);

  useEffect(() => {
    quoteWizardOpenRef.current = quoteWizardOpen;
    syncScrollAndLenisLock();
  }, [quoteWizardOpen, inlineStep, syncScrollAndLenisLock]);

  useEffect(() => {
    if (inlineStep < 2) return;
    const handleResize = () => syncScrollAndLenisLock();
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && window.innerWidth < 640 && !quoteWizardOpenRef.current) {
        e.preventDefault();
        goToInlineStep(1, 'back');
      }
    };
    window.addEventListener('resize', handleResize);
    document.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [inlineStep, syncScrollAndLenisLock, goToInlineStep]);

  const handleMenuOpenChange = useCallback(
    (isOpen: boolean) => {
      mobileMenuOpenRef.current = isOpen;
      syncScrollAndLenisLock();
    },
    [syncScrollAndLenisLock]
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

  const handleInlineSelectProperty = (val: PropertyType) => {
    setInlineCurrentStepSelection(val);
    setInlineFormData((prev) => ({ ...prev, property: val }));
    goToInlineStep(2, 'forward');
  };

  const handleInlineSelectRoof = (val: RoofType) => {
    setInlineCurrentStepSelection(val);
    setInlineFormData((prev) => ({ ...prev, roof: val }));
    goToInlineStep(3, 'forward');
  };

  const handleInlineSelectMaterial = (val: MaterialInterest) => {
    setInlineCurrentStepSelection(val);
    setInlineFormData((prev) => ({ ...prev, material: val }));
    goToInlineStep(4, 'forward');
  };

  const handleInlineContinueArea = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = validateArea(inlineFormData.area);
    if (!res.valid) {
      setInlineError(res.error || 'Please enter a valid area.');
      return;
    }
    goToInlineStep(5, 'forward');
  };

  const handleInlineContinuePincode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = validatePincode(inlineFormData.pincode);
    if (!res.valid) {
      setInlineError(res.error || 'Please enter a valid 6-digit pincode.');
      return;
    }
    goToInlineStep(6, 'forward');
  };

  const handleInlineContinueName = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = validateName(inlineFormData.name);
    if (!res.valid) {
      setInlineError(res.error || 'Please enter your name.');
      return;
    }
    goToInlineStep(7, 'forward');
  };

  const handleRadioGroupKeyDown = <T extends string>(
    e: React.KeyboardEvent<HTMLDivElement>,
    options: readonly T[],
    currentVal: T | '',
    onSelect: (val: T) => void
  ) => {
    if (
      e.key !== 'ArrowRight' &&
      e.key !== 'ArrowDown' &&
      e.key !== 'ArrowLeft' &&
      e.key !== 'ArrowUp'
    ) {
      return;
    }
    e.preventDefault();
    const buttons = Array.from(
      e.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="radio"]')
    );
    if (buttons.length === 0) return;
    const activeIndex = buttons.findIndex((btn) => btn === document.activeElement);
    const currentIndex =
      activeIndex >= 0
        ? activeIndex
        : Math.max(0, options.indexOf(currentVal as T));
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = (currentIndex + delta + options.length) % options.length;
    buttons[nextIndex]?.focus();
    void onSelect;
  };

  const inlineProgressPercentage = Math.round((inlineStep / INLINE_TOTAL_STEPS) * 100);
  const inlineWhatsappUrl = buildWhatsAppQuoteUrl(inlineFormData);
  const inlineWhatsappPreviewText = formatQuoteWhatsAppMessage(inlineFormData);

  const slideTransitionClass =
    slidePhase === 'enter-forward'
      ? 'opacity-0 translate-x-6'
      : slidePhase === 'enter-back'
      ? 'opacity-0 -translate-x-6'
      : 'opacity-100 translate-x-0 transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none motion-reduce:transform-none';

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#2B2724]">
      {/* Accessible Skip Link */}
      <a href="#main-content" className="skip-link">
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
        <ScrollSqueeze
          covered={
            <Hero
              onOpenQuote={handleOpenQuote}
              onOpenContactSheet={() => setContactSheetOpen(true)}
            />
          }
        >
            {/* SECTION 2: SERVICES */}
            <ServicesSection />
        </ScrollSqueeze>

            {/* SECTION 3: MATERIALS */}
            <MaterialsSection />

            {/* SECTION 4 -> 5: OUR WORK slides up over HOW WE WORK */}
            <ScrollSqueeze covered={<HowWeWorkSection />}>
              {/* SECTION 5: OUR WORK (GALLERY) */}
              <GallerySection />
            </ScrollSqueeze>

            {/* SECTION 6: INLINE QUOTE WIZARD SECTION (05) */}
            <section
              id="quote-section"
              aria-labelledby="quote-section-heading"
              onPointerDownCapture={(e) => {
                inlineLastPointerPosRef.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerMove={(e) => {
                if (e.pointerType !== 'mouse' || inlineHoverReady) return;
                const prev = inlineLastPointerPosRef.current;
                if (prev && Math.abs(e.clientX - prev.x) <= 1 && Math.abs(e.clientY - prev.y) <= 1) {
                  return;
                }
                inlineLastPointerPosRef.current = null;
                setInlineHoverReady(true);
              }}
              className={`py-16 sm:py-24 bg-[#EFECE6]/55 border-b border-[#D9D2C5] overflow-hidden ${
                inlineHoverReady ? 'wizard-hover-ready' : ''
              }`}
            >
              <div className="max-w-[1200px] mx-auto px-[20px] sm:px-6 lg:px-8">
                {inlineStep === 1 ? (
                  <div className={`space-y-8 ${slideTransitionClass}`}>
                    <div className="space-y-3">
                      <span className="block text-[12px] uppercase tracking-[0.16em] font-semibold text-[#99193A] tabular-nums">
                        GET YOUR QUOTE IN 1 MINUTE
                      </span>
                      <h2
                        id="quote-section-heading"
                        ref={inlineStepHeadingRef}
                        tabIndex={-1}
                        className="font-display text-[clamp(2rem,3.8vw,3.35rem)] leading-[1.1] font-normal text-[#2B2724] text-balance focus:outline-none focus-visible:outline-2 focus-visible:outline-[#99193A]"
                      >
                        What kind of building is it?
                      </h2>
                    </div>

                    <div
                      role="radiogroup"
                      aria-labelledby="quote-section-heading"
                      onKeyDown={(e) =>
                        handleRadioGroupKeyDown(
                          e,
                          INLINE_PROPERTY_OPTIONS,
                          inlineFormData.property,
                          handleInlineSelectProperty
                        )
                      }
                      className="grid grid-cols-1 sm:grid-cols-3 gap-4"
                    >
                      {INLINE_PROPERTY_OPTIONS.map((option) => {
                        const selected = inlineCurrentStepSelection === option;
                        return (
                          <button
                            key={`inline-step-${inlineStep}-${option}`}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={option}
                            onClick={() => handleInlineSelectProperty(option)}
                            className={`glass-wizard-option min-h-[56px] px-6 py-4 rounded-[16px] text-[17px] font-medium cursor-pointer text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#99193A] ${
                              selected ? 'glass-wizard-option--selected font-semibold' : ''
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>

                    {/* Thin maroon progress line below, at 1/7 */}
                    <div
                      className="w-full h-[2px] bg-[#D9D2C5]/60 rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={inlineProgressPercentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Quote wizard progress"
                    >
                      <div
                        className="w-full h-full bg-[#99193A] origin-left transition-transform duration-300 ease-out motion-reduce:transition-none"
                        style={{ transform: `scaleX(${1 / INLINE_TOTAL_STEPS})` }}
                      />
                    </div>
                  </div>
                ) : (
                  /* Steps 2 to 7: continues in place on desktop, full-screen sheet on mobile */
                  <div
                    data-lenis-prevent
                    role="region"
                    aria-labelledby="quote-section-heading"
                    className="glass-wizard-panel max-sm:fixed max-sm:inset-0 max-sm:h-[100dvh] max-sm:z-[70] max-sm:rounded-none sm:max-w-[680px] sm:mx-auto sm:rounded-[24px] flex flex-col overflow-hidden"
                  >
                    {/* Header bar with Back button and progress bar */}
                    <div className="shrink-0">
                      <div className="wizard-fluted-accent px-5 sm:px-6 py-3.5 max-sm:pt-[calc(14px+env(safe-area-inset-top,0px))] border-b border-[#D9D2C5]/70 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => goToInlineStep(inlineStep - 1, 'back')}
                            aria-label="Go to previous step"
                            className="glass-wizard-option relative inline-flex items-center justify-center h-[36px] min-w-[76px] px-4 rounded-full text-[13px] font-semibold leading-none text-[#2B2724] whitespace-nowrap cursor-pointer before:content-[''] before:absolute before:-inset-y-1 before:inset-x-0"
                          >
                            Back
                          </button>
                          <span className="inline-flex items-center justify-center h-[28px] px-3.5 rounded-full bg-[#99193A] text-[12px] uppercase tracking-[0.14em] font-semibold leading-none text-[#FFFFFF] tabular-nums whitespace-nowrap">
                            Step 0{inlineStep} of 0{INLINE_TOTAL_STEPS}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => goToInlineStep(1, 'back')}
                          aria-label="Close quote wizard"
                          className="glass-wizard-option relative sm:hidden inline-flex items-center justify-center h-[36px] min-w-[76px] px-4 rounded-full text-[13px] font-semibold leading-none text-[#2B2724] whitespace-nowrap cursor-pointer before:content-[''] before:absolute before:-inset-y-1 before:inset-x-0"
                        >
                          Close
                        </button>
                      </div>

                      {/* Thin maroon progress bar */}
                      <div
                        className="w-full h-[3px] bg-[#EFECE6] overflow-hidden"
                        role="progressbar"
                        aria-valuenow={inlineProgressPercentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Quote wizard progress"
                      >
                        <div
                          className="w-full h-full bg-[#99193A] origin-left transition-transform duration-300 ease-out motion-reduce:transition-none"
                          style={{ transform: `scaleX(${inlineProgressPercentage / 100})` }}
                        />
                      </div>
                    </div>

                    {/* Step Body (Steps 2 to 7) with smooth slide transition */}
                    <div
                      ref={inlineStepBodyRef}
                      data-lenis-prevent
                      className={`flex-1 min-h-0 overflow-y-auto overscroll-contain p-6 sm:p-8 ${slideTransitionClass}`}
                    >
                      <div className="min-h-full flex flex-col justify-center">
                      {inlineStep === 2 && (
                        <div className="space-y-6">
                          <div>
                            <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                              Roof Structure
                            </p>
                            <h2
                              id="quote-section-heading"
                              ref={inlineStepHeadingRef}
                              tabIndex={-1}
                              className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#99193A]"
                            >
                              What is the roof type?
                            </h2>
                          </div>

                          <div
                            role="radiogroup"
                            aria-labelledby="quote-section-heading"
                            onKeyDown={(e) =>
                              handleRadioGroupKeyDown(
                                e,
                                INLINE_ROOF_OPTIONS,
                                inlineFormData.roof,
                                handleInlineSelectRoof
                              )
                            }
                            className="space-y-3 pt-2"
                          >
                            {INLINE_ROOF_OPTIONS.map((option) => {
                              const selected = inlineCurrentStepSelection === option;
                              return (
                                <button
                                  key={`inline-step-${inlineStep}-${option}`}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  aria-label={option}
                                  onClick={() => handleInlineSelectRoof(option)}
                                  className={`glass-wizard-option w-full min-h-[56px] px-5 py-4 text-left rounded-[16px] flex items-center justify-between cursor-pointer ${
                                    selected ? 'glass-wizard-option--selected font-semibold' : ''
                                  }`}
                                >
                                  <span className="text-[17px]">{option}</span>
                                  <span
                                    className={`text-[12px] uppercase tracking-[0.12em] ${
                                      selected ? 'text-[#FFFFFF]/85' : 'text-[#57504B]'
                                    }`}
                                  >
                                    Select
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {inlineStep === 3 && (
                        <div className="space-y-6">
                          <div>
                            <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                              Material Interest
                            </p>
                            <h2
                              id="quote-section-heading"
                              ref={inlineStepHeadingRef}
                              tabIndex={-1}
                              className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#99193A]"
                            >
                              Which roofing material are you considering?
                            </h2>
                          </div>

                          <div
                            role="radiogroup"
                            aria-labelledby="quote-section-heading"
                            onKeyDown={(e) =>
                              handleRadioGroupKeyDown(
                                e,
                                INLINE_MATERIAL_OPTIONS,
                                inlineFormData.material,
                                handleInlineSelectMaterial
                              )
                            }
                            className="space-y-3 pt-2"
                          >
                            {INLINE_MATERIAL_OPTIONS.map((option) => {
                              const selected = inlineCurrentStepSelection === option;
                              return (
                                <button
                                  key={`inline-step-${inlineStep}-${option}`}
                                  type="button"
                                  role="radio"
                                  aria-checked={selected}
                                  aria-label={option}
                                  onClick={() => handleInlineSelectMaterial(option)}
                                  className={`glass-wizard-option w-full min-h-[56px] px-5 py-4 text-left rounded-[16px] flex items-center justify-between cursor-pointer ${
                                    selected ? 'glass-wizard-option--selected font-semibold' : ''
                                  }`}
                                >
                                  <span className="text-[17px]">{option}</span>
                                  <span
                                    className={`text-[12px] uppercase tracking-[0.12em] ${
                                      selected ? 'text-[#FFFFFF]/85' : 'text-[#57504B]'
                                    }`}
                                  >
                                    Select
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {inlineStep === 4 && (
                        <form onSubmit={handleInlineContinueArea} className="space-y-6" noValidate>
                          <div>
                            <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                              Approximate Area
                            </p>
                            <h2
                              id="quote-section-heading"
                              ref={inlineStepHeadingRef}
                              tabIndex={-1}
                              className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#99193A]"
                            >
                              Approximate roof area in sq ft
                            </h2>
                          </div>

                          <div className="space-y-4">
                            <div>
                              <label
                                htmlFor="inline-wizard-area-input"
                                className="block text-[13px] font-medium text-[#57504B] mb-2"
                              >
                                Enter area in sq ft (or select a quick range below)
                              </label>
                              <input
                                id="inline-wizard-area-input"
                                type="text"
                                inputMode="numeric"
                                required
                                value={inlineFormData.area}
                                onChange={(e) => {
                                  setInlineCurrentStepSelection(null);
                                  setInlineFormData((prev) => ({ ...prev, area: e.target.value }));
                                  if (inlineError) setInlineError('');
                                }}
                                placeholder="e.g. 1800"
                                aria-invalid={Boolean(inlineError)}
                                className="w-full min-h-[52px] px-4 py-3 rounded-[16px] border border-[#C8BFB0] bg-[#FFFFFF]/80 text-[16px] text-[#2B2724] placeholder:text-[#57504B]/60 transition-colors duration-300 ease-out"
                              />
                            </div>

                            <div>
                              <span className="block text-[12px] uppercase tracking-[0.12em] text-[#57504B] mb-2.5">
                                Quick-range selection (sq ft)
                              </span>
                              <div className="grid grid-cols-2 gap-3">
                                {QUICK_AREA_RANGES.map((range) => {
                                  const active = inlineCurrentStepSelection === range;
                                  return (
                                    <button
                                      key={`inline-step-${inlineStep}-${range}`}
                                      type="button"
                                      aria-pressed={active}
                                      onClick={() => {
                                        setInlineCurrentStepSelection(range);
                                        setInlineFormData((prev) => ({ ...prev, area: range }));
                                        setInlineError('');
                                      }}
                                      className={`glass-wizard-option min-h-[48px] px-4 py-2.5 rounded-[16px] text-[14px] font-medium cursor-pointer tabular-nums ${
                                        active ? 'glass-wizard-option--selected font-semibold' : ''
                                      }`}
                                    >
                                      {range}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {inlineError && (
                              <p role="alert" className="text-[14px] font-medium text-[#99193A]">
                                {inlineError}
                              </p>
                            )}
                          </div>

                          <div className="pt-2">
                            <button
                              type="submit"
                              className="w-full min-h-[52px] inline-flex items-center justify-center px-6 py-3.5 bg-[#99193A] hover:bg-[#7D142F] text-[#FFFFFF] text-[15px] font-semibold leading-none rounded-[16px] shadow-[0_8px_32px_rgba(43,39,36,0.10)] transition-colors duration-300 ease-out cursor-pointer"
                            >
                              Continue
                            </button>
                          </div>
                        </form>
                      )}

                      {inlineStep === 5 && (
                        <form onSubmit={handleInlineContinuePincode} className="space-y-6" noValidate>
                          <div>
                            <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                              Property Location
                            </p>
                            <h2
                              id="quote-section-heading"
                              ref={inlineStepHeadingRef}
                              tabIndex={-1}
                              className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#99193A]"
                            >
                              What is the 6-digit property pincode?
                            </h2>
                          </div>

                          <div className="space-y-3">
                            <label
                              htmlFor="inline-wizard-pincode-input"
                              className="block text-[13px] font-medium text-[#57504B]"
                            >
                              6-digit Indian Pincode (first digit 1–9)
                            </label>
                            <input
                              id="inline-wizard-pincode-input"
                              type="text"
                              inputMode="numeric"
                              required
                              pattern="^[1-9][0-9]{5}$"
                              maxLength={6}
                              value={inlineFormData.pincode}
                              onChange={(e) => {
                                setInlineFormData((prev) => ({ ...prev, pincode: e.target.value }));
                                if (inlineError) setInlineError('');
                              }}
                              placeholder="e.g. 676505"
                              aria-invalid={Boolean(inlineError)}
                              aria-describedby={inlineError ? 'inline-pincode-error-msg' : undefined}
                              className="w-full min-h-[52px] px-4 py-3 rounded-[16px] border border-[#C8BFB0] bg-[#FFFFFF]/80 text-[18px] tracking-[0.08em] tabular-nums text-[#2B2724] placeholder:text-[#57504B]/60 transition-colors duration-300 ease-out"
                            />
                            {inlineError && (
                              <p
                                id="inline-pincode-error-msg"
                                role="alert"
                                className="text-[14px] font-medium text-[#99193A]"
                              >
                                {inlineError}
                              </p>
                            )}
                          </div>

                          <div className="pt-2">
                            <button
                              type="submit"
                              className="w-full min-h-[52px] inline-flex items-center justify-center px-6 py-3.5 bg-[#99193A] hover:bg-[#7D142F] text-[#FFFFFF] text-[15px] font-semibold leading-none rounded-[16px] shadow-[0_8px_32px_rgba(43,39,36,0.10)] transition-colors duration-300 ease-out cursor-pointer"
                            >
                              Continue
                            </button>
                          </div>
                        </form>
                      )}

                      {inlineStep === 6 && (
                        <form onSubmit={handleInlineContinueName} className="space-y-6" noValidate>
                          <div>
                            <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                              Your Details
                            </p>
                            <h2
                              id="quote-section-heading"
                              ref={inlineStepHeadingRef}
                              tabIndex={-1}
                              className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#99193A]"
                            >
                              What is your name?
                            </h2>
                          </div>

                          <div className="space-y-3">
                            <label
                              htmlFor="inline-wizard-name-input"
                              className="block text-[13px] font-medium text-[#57504B]"
                            >
                              Full Name
                            </label>
                            <input
                              id="inline-wizard-name-input"
                              type="text"
                              required
                              minLength={2}
                              maxLength={80}
                              autoComplete="name"
                              value={inlineFormData.name}
                              onChange={(e) => {
                                setInlineFormData((prev) => ({ ...prev, name: e.target.value }));
                                if (inlineError) setInlineError('');
                              }}
                              placeholder="Enter your name"
                              aria-invalid={Boolean(inlineError)}
                              className="w-full min-h-[52px] px-4 py-3 rounded-[16px] border border-[#C8BFB0] bg-[#FFFFFF]/80 text-[16px] text-[#2B2724] placeholder:text-[#57504B]/60 transition-colors duration-300 ease-out"
                            />
                            {inlineError && (
                              <p role="alert" className="text-[14px] font-medium text-[#99193A]">
                                {inlineError}
                              </p>
                            )}
                          </div>

                          <div className="pt-2">
                            <button
                              type="submit"
                              className="w-full min-h-[52px] inline-flex items-center justify-center px-6 py-3.5 bg-[#99193A] hover:bg-[#7D142F] text-[#FFFFFF] text-[15px] font-semibold leading-none rounded-[16px] shadow-[0_8px_32px_rgba(43,39,36,0.10)] transition-colors duration-300 ease-out cursor-pointer"
                            >
                              Review Quote Request
                            </button>
                          </div>
                        </form>
                      )}

                      {inlineStep === 7 && (
                        <div className="space-y-4">
                          <div>
                            <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-1.5">
                              Review &amp; Send
                            </p>
                            <h2
                              id="quote-section-heading"
                              ref={inlineStepHeadingRef}
                              tabIndex={-1}
                              className="font-display text-[24px] sm:text-[28px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#99193A]"
                            >
                              Review your details
                            </h2>
                          </div>

                          <dl className="divide-y divide-[#D9D2C5] border-t border-b border-[#D9D2C5] text-[15px]">
                            {[
                              { label: 'Property', value: inlineFormData.property, targetStep: 1 },
                              { label: 'Roof', value: inlineFormData.roof, targetStep: 2 },
                              { label: 'Material', value: inlineFormData.material, targetStep: 3 },
                              { label: 'Area', value: `${inlineFormData.area} sq ft`, targetStep: 4 },
                              { label: 'Pincode', value: inlineFormData.pincode, targetStep: 5 },
                              { label: 'Name', value: inlineFormData.name, targetStep: 6 },
                            ].map((row) => (
                              <div
                                key={row.label}
                                className="py-2.5 flex items-center justify-between gap-4"
                              >
                                <div>
                                  <dt className="text-[12px] uppercase tracking-[0.1em] text-[#57504B]">
                                    {row.label}
                                  </dt>
                                  <dd className="font-semibold text-[#2B2724]">{row.value}</dd>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => goToInlineStep(row.targetStep, 'back')}
                                  className="inline-flex items-center justify-center min-h-[40px] min-w-[56px] px-3.5 rounded-full text-[13px] font-semibold text-[#99193A] hover:text-[#7D142F] no-underline hover:underline decoration-[#99193A] underline-offset-4 cursor-pointer"
                                >
                                  Edit
                                </button>
                              </div>
                            ))}
                          </dl>

                          {/* Preview of the exact message */}
                          <div className="p-3.5 rounded-[16px] bg-[#FFFFFF]/70 border border-[#D9D2C5] text-[13px] text-[#57504B]">
                            <span className="block text-[11px] uppercase tracking-[0.1em] font-semibold text-[#2B2724] mb-1">
                              Ready WhatsApp Message:
                            </span>
                            <p className="text-[#2B2724] leading-[1.5]">{inlineWhatsappPreviewText}</p>
                          </div>

                          {/* Consent line above the button */}
                          <p className="text-[13px] leading-[1.6] text-[#57504B]">
                            By tapping Send, you agree to share these details with Lamdec Roofings on WhatsApp so we can prepare your quote.{' '}
                            <button
                              type="button"
                              onClick={() => {
                                if (typeof window !== 'undefined' && window.innerWidth < 640) {
                                  goToInlineStep(1, 'back');
                                }
                                handleOpenPrivacy();
                              }}
                              className="text-[#99193A] hover:text-[#7D142F] font-semibold no-underline hover:underline decoration-[#99193A] underline-offset-4 cursor-pointer"
                            >
                              See our Privacy page.
                            </button>
                          </p>

                          <div className="space-y-2.5">
                            <a
                              href={inlineWhatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full min-h-[52px] px-6 py-3.5 bg-[#99193A] hover:bg-[#7D142F] text-[#FFFFFF] text-[16px] font-semibold leading-none rounded-[16px] shadow-[0_8px_32px_rgba(43,39,36,0.10)] transition-colors duration-300 ease-out flex items-center justify-center text-center"
                            >
                              Send on WhatsApp
                            </a>

                            <p className="text-[13px] text-center text-[#57504B]">
                              WhatsApp will open with your message ready. Tap Send to share it with us.
                            </p>
                          </div>
                        </div>
                      )}
                      </div>
                    </div>

                    {/* Quiet footer inside wizard */}
                    <div className="shrink-0 px-6 py-3.5 bg-[#EFECE6] border-t border-[#D9D2C5]/70 flex items-center justify-between text-[12px] text-[#57504B]">
                      <span>Lamdec Roofings &middot; +91 73061 56061</span>
                      <span>Direct WhatsApp enquiry</span>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* SECTION 7: LOCATIONS (06) */}
            <LocationsSection />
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
