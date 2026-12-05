import React, { useState, useEffect, useRef, useCallback } from 'react';
import { gsap, useGSAP, DUR, EASE, EASE_IN, STAGGER, STEP_SHIFT, d, prefersReducedMotion } from '../animation/gsap';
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
} from '../utils/quoteLogic';

interface QuoteWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPrivacy: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onAnimationStateChange?: (animating: boolean) => void;
}

const PROPERTY_OPTIONS: PropertyType[] = ['House', 'Commercial', 'Industrial'];
const ROOF_OPTIONS: RoofType[] = ['Sloped', 'Flat', 'Not sure'];
const MATERIAL_OPTIONS: MaterialInterest[] = ['Shingles', 'Stone-coated', 'Need guidance'];

const TOTAL_STEPS = 7;

export const QuoteWizardModal: React.FC<QuoteWizardModalProps> = ({
  isOpen,
  onClose,
  onOpenPrivacy,
  triggerRef,
  onAnimationStateChange,
}) => {
  const [isRendered, setIsRendered] = useState<boolean>(isOpen);
  const [step, setStep] = useState<number>(1);
  const [formData, setFormData] = useState<QuoteFormData>({
    property: '',
    roof: '',
    material: '',
    area: '',
    pincode: '',
    name: '',
  });
  const [error, setError] = useState<string>('');
  const [currentStepSelection, setCurrentStepSelection] = useState<string | null>(null);
  const [hoverReady, setHoverReady] = useState<boolean>(false);

  const scrimRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const stepBodyRef = useRef<HTMLDivElement>(null);
  const stepInnerRef = useRef<HTMLDivElement>(null);
  const prevStepRef = useRef<number>(1);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const isAnimatingRef = useRef<boolean>(false);
  const isClosingRef = useRef<boolean>(false);
  const lastPointerPosRef = useRef<{ x: number; y: number } | null>(null);

  const restoreTriggerFocus = useCallback(() => {
    const triggerEl = triggerRef?.current;
    if (triggerEl && typeof triggerEl.focus === 'function') {
      triggerEl.focus({ preventScroll: true });
      if (document.activeElement === triggerEl) {
        return;
      }
    }
    const fallbackMenuBtn = document.querySelector<HTMLElement>(
      'button[aria-controls="mobile-fullscreen-menu"]'
    );
    fallbackMenuBtn?.focus({ preventScroll: true });
  }, [triggerRef]);

  // Open/close timelines live in this component's GSAP context
  const { contextSafe } = useGSAP({ scope: dialogRef });

  const requestClose = useCallback(
    contextSafe((afterClose?: () => void) => {
      // A close during the open animation takes over from wherever it is (never ignored)
      if (isClosingRef.current) return;

      const scrimEl = scrimRef.current;
      const dialogEl = dialogRef.current;

      const finish = () => {
        isAnimatingRef.current = false;
        isClosingRef.current = false;
        onAnimationStateChange?.(false);
        setIsRendered(false);
        onClose();
        if (afterClose) {
          afterClose();
        } else {
          restoreTriggerFocus();
        }
      };

      if (prefersReducedMotion() || !scrimEl || !dialogEl) {
        finish();
        return;
      }

      isAnimatingRef.current = true;
      isClosingRef.current = true;
      onAnimationStateChange?.(true);

      const isMobile = window.innerWidth < 640;
      gsap.killTweensOf([scrimEl, dialogEl]);
      gsap.killTweensOf(dialogEl.querySelectorAll('*'));
      gsap
        .timeline({ defaults: { ease: EASE_IN, duration: DUR.fast }, onComplete: finish })
        .to(scrimEl, { opacity: 0 }, 0)
        .to(dialogEl, { opacity: 0, y: isMobile ? 48 : 24 }, 0);
    }),
    [onAnimationStateChange, onClose, restoreTriggerFocus]
  );

  // Sync mount state when opened
  useEffect(() => {
    if (isOpen) {
      isClosingRef.current = false;
      setCurrentStepSelection(null);
      setHoverReady(false);
      setIsRendered(true);
    }
  }, [isOpen]);

  // Entrance: one timeline for scrim, panel and the first step's options
  useGSAP(
    () => {
      if (!isOpen || !isRendered) return;
      const scrimEl = scrimRef.current;
      const dialogEl = dialogRef.current;
      if (!scrimEl || !dialogEl) return;

      const step1Items = dialogEl.querySelectorAll<HTMLElement>('.wizard-step1-item');

      if (prefersReducedMotion()) {
        isAnimatingRef.current = false;
        onAnimationStateChange?.(false);
        gsap.set([scrimEl, dialogEl], { opacity: 1, y: 0 });
        return;
      }

      isAnimatingRef.current = true;
      onAnimationStateChange?.(true);

      const isMobile = window.innerWidth < 640;
      const tl = gsap.timeline({
        defaults: { ease: EASE, duration: DUR.slow },
        onComplete: () => {
          isAnimatingRef.current = false;
          onAnimationStateChange?.(false);
        },
      });
      tl.fromTo(scrimEl, { opacity: 0 }, { opacity: 1 }, 0).fromTo(
        dialogEl,
        { opacity: 0, y: isMobile ? 48 : 24 },
        { opacity: 1, y: 0 },
        0
      );
      if (step1Items.length > 0) {
        tl.fromTo(
          step1Items,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, stagger: STAGGER, clearProps: 'transform,opacity' },
          0.06
        );
      }
    },
    { dependencies: [isOpen, isRendered] }
  );

  useEffect(() => {
    if (!isOpen || !isRendered) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
      } else if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"])'
        );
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
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isRendered, requestClose]);

  const blurActiveElement = useCallback(() => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const goToStep = useCallback(
    (nextStep: number) => {
      blurActiveElement();
      setCurrentStepSelection(null);
      setHoverReady(false);
      setError('');
      setStep(nextStep);
    },
    [blurActiveElement]
  );

  useEffect(() => {
    setCurrentStepSelection(null);
    setHoverReady(false);
    setError('');
    if (stepBodyRef.current) {
      stepBodyRef.current.scrollTop = 0;
    }
  }, [step, isOpen]);

  // Step change: one timeline slides the new step in (from the right on
  // Continue, from the left on Back) while the progress bar fills to match
  useGSAP(
    () => {
      const fill = progressFillRef.current;
      const prev = prevStepRef.current;
      prevStepRef.current = step;
      if (!fill) return;
      const to = step / TOTAL_STEPS;
      if (prev === step) {
        gsap.set(fill, { scaleX: to, transformOrigin: '0% 50%' });
        return;
      }
      const dir = step > prev ? 1 : -1;
      const tl = gsap.timeline({ defaults: { ease: EASE } });
      if (stepInnerRef.current) {
        tl.fromTo(
          stepInnerRef.current,
          { opacity: 0, x: dir * STEP_SHIFT },
          { opacity: 1, x: 0, duration: d(DUR.base), clearProps: 'transform,opacity' },
          0
        );
      }
      tl.fromTo(
        fill,
        { scaleX: prev / TOTAL_STEPS, transformOrigin: '0% 50%' },
        { scaleX: to, duration: d(DUR.slow) },
        0
      );
    },
    { dependencies: [step, isRendered] }
  );

  useEffect(() => {
    if (!isOpen || !isRendered) return;
    blurActiveElement();
    const timer = window.setTimeout(() => {
      stepHeadingRef.current?.focus({ preventScroll: true });
    }, 40);
    return () => window.clearTimeout(timer);
  }, [step, isOpen, isRendered, blurActiveElement]);

  if (!isRendered) return null;

  const progressPercentage = Math.round((step / TOTAL_STEPS) * 100);

  const handleBack = () => {
    if (step > 1) {
      goToStep(step - 1);
    }
  };

  const handleSelectProperty = (val: PropertyType) => {
    setCurrentStepSelection(val);
    setFormData((prev) => ({ ...prev, property: val }));
    goToStep(2);
  };

  const handleSelectRoof = (val: RoofType) => {
    setCurrentStepSelection(val);
    setFormData((prev) => ({ ...prev, roof: val }));
    goToStep(3);
  };

  const handleSelectMaterial = (val: MaterialInterest) => {
    setCurrentStepSelection(val);
    setFormData((prev) => ({ ...prev, material: val }));
    goToStep(4);
  };

  const handleContinueArea = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = validateArea(formData.area);
    if (!res.valid) {
      setError(res.error || 'Please enter a valid area.');
      return;
    }
    goToStep(5);
  };

  const handleContinuePincode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = validatePincode(formData.pincode);
    if (!res.valid) {
      setError(res.error || 'Please enter a valid 6-digit pincode.');
      return;
    }
    goToStep(6);
  };

  const handleContinueName = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = validateName(formData.name);
    if (!res.valid) {
      setError(res.error || 'Please enter your name.');
      return;
    }
    goToStep(7);
  };

  const whatsappUrl = buildWhatsAppQuoteUrl(formData);
  const whatsappPreviewText = formatQuoteWhatsAppMessage(formData);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-stretch sm:items-center justify-center sm:p-6 overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      {/* Faint scrim (rgba(43,39,36,0.18), opacity only, no blur) */}
      <div
        ref={scrimRef}
        aria-hidden="true"
        onClick={() => requestClose()}
        className="quote-wizard-scrim fixed inset-0 pointer-events-auto"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-wizard-title"
        onPointerDownCapture={(e) => {
          lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || hoverReady) return;
          const prev = lastPointerPosRef.current;
          if (prev && Math.abs(e.clientX - prev.x) <= 1 && Math.abs(e.clientY - prev.y) <= 1) {
            return;
          }
          lastPointerPosRef.current = null;
          setHoverReady(true);
        }}
        className={`glass-wizard-panel relative z-10 w-full sm:max-w-[600px] h-full max-sm:h-[100dvh] sm:h-auto sm:max-h-[90vh] max-sm:rounded-none sm:rounded-[24px] flex flex-col overflow-hidden ${
          hoverReady ? 'wizard-hover-ready' : ''
        }`}
      >
        {/* Subtle CSS-only fluted glass header bar */}
        <div className="shrink-0">
          <div className="wizard-fluted-accent px-5 sm:px-6 py-3.5 max-sm:pt-[calc(14px+env(safe-area-inset-top,0px))] border-b border-[#D9D2C5]/70 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {step > 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="Go to previous step"
                  className="glass-wizard-option relative inline-flex items-center justify-center h-[36px] min-w-[76px] px-4 rounded-full text-[13px] font-semibold leading-none text-[#2B2724] whitespace-nowrap cursor-pointer before:content-[''] before:absolute before:-inset-y-1 before:inset-x-0"
                >
                  Back
                </button>
              )}
              <span className="inline-flex items-center justify-center h-[28px] px-3.5 rounded-full bg-brand-maroon text-[12px] uppercase tracking-[0.14em] font-semibold leading-none text-[#FFFFFF] tabular-nums whitespace-nowrap">
                Step 0{step} of 0{TOTAL_STEPS}
              </span>
            </div>

            <button
              type="button"
              onClick={() => requestClose()}
              aria-label="Close quote wizard"
              className="glass-wizard-option relative inline-flex items-center justify-center h-[36px] min-w-[76px] px-4 rounded-full text-[13px] font-semibold leading-none text-[#2B2724] whitespace-nowrap cursor-pointer before:content-[''] before:absolute before:-inset-y-1 before:inset-x-0"
            >
              Close
            </button>
          </div>

          {/* Thin maroon progress bar (transform only, no width/height animation) */}
          <div
            className="w-full h-[3px] bg-[#EFECE6] overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Quote wizard progress"
          >
            <div
              ref={progressFillRef}
              data-progress-fill
              className="w-full h-full bg-brand-maroon origin-left"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>

        {/* Step Body — One Question Per Screen */}
        <div
          ref={stepBodyRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-6 sm:p-8"
        >
          <div ref={stepInnerRef} className="min-h-full flex flex-col justify-center">
          {step === 1 && (
            <div className="space-y-6">
              <div className="wizard-step1-item">
                <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                  Property Type
                </p>
                <h2
                  id="quote-wizard-title"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                >
                  What kind of property are we roofing?
                </h2>
              </div>

              <div className="space-y-3 pt-2">
                {PROPERTY_OPTIONS.map((option) => {
                  const selected = currentStepSelection === option;
                  return (
                    <button
                      key={`step-${step}-${option}`}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectProperty(option)}
                      className={`wizard-step1-item glass-wizard-option w-full min-h-[56px] px-5 py-4 text-left rounded-[16px] flex items-center justify-between cursor-pointer ${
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

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                  Roof Structure
                </p>
                <h2
                  id="quote-wizard-title"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                >
                  What is the roof type?
                </h2>
              </div>

              <div className="space-y-3 pt-2">
                {ROOF_OPTIONS.map((option) => {
                  const selected = currentStepSelection === option;
                  return (
                    <button
                      key={`step-${step}-${option}`}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectRoof(option)}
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

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                  Material Interest
                </p>
                <h2
                  id="quote-wizard-title"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                >
                  Which roofing material are you considering?
                </h2>
              </div>

              <div className="space-y-3 pt-2">
                {MATERIAL_OPTIONS.map((option) => {
                  const selected = currentStepSelection === option;
                  return (
                    <button
                      key={`step-${step}-${option}`}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectMaterial(option)}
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

          {step === 4 && (
            <form onSubmit={handleContinueArea} className="space-y-6" noValidate>
              <div>
                <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                  Approximate Area
                </p>
                <h2
                  id="quote-wizard-title"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                >
                  Approximate roof area in sq ft
                </h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="wizard-area-input"
                    className="block text-[13px] font-medium text-[#57504B] mb-2"
                  >
                    Enter area in sq ft (or select a quick range below)
                  </label>
                  <input
                    id="wizard-area-input"
                    type="text"
                    inputMode="numeric"
                    required
                    value={formData.area}
                    onChange={(e) => {
                      setCurrentStepSelection(null);
                      setFormData((prev) => ({ ...prev, area: e.target.value }));
                      if (error) setError('');
                    }}
                    placeholder="e.g. 1800"
                    aria-invalid={Boolean(error)}
                    className="w-full min-h-[52px] px-4 py-3 rounded-[16px] border border-[#C8BFB0] bg-[#FFFFFF]/80 text-[16px] text-[#2B2724] placeholder:text-[#57504B]/60 transition-colors duration-300 ease-out"
                  />
                </div>

                <div>
                  <span className="block text-[12px] uppercase tracking-[0.12em] text-[#57504B] mb-2.5">
                    Quick-range selection (sq ft)
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    {QUICK_AREA_RANGES.map((range) => {
                      const active = currentStepSelection === range;
                      return (
                        <button
                          key={`step-${step}-${range}`}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setCurrentStepSelection(range);
                            setFormData((prev) => ({ ...prev, area: range }));
                            setError('');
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

                {error && (
                  <p role="alert" className="text-[14px] font-medium text-brand-maroon">
                    {error}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full min-h-[52px] bg-brand-maroon hover:bg-brand-maroon-dark text-[#FFFFFF] text-[15px] font-semibold rounded-[16px] shadow-[0_8px_32px_rgba(43,39,36,0.10)] transition-colors duration-300 ease-out cursor-pointer"
                >
                  Continue
                </button>
              </div>
            </form>
          )}

          {step === 5 && (
            <form onSubmit={handleContinuePincode} className="space-y-6" noValidate>
              <div>
                <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                  Property Location
                </p>
                <h2
                  id="quote-wizard-title"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                >
                  What is the 6-digit property pincode?
                </h2>
              </div>

              <div className="space-y-3">
                <label
                  htmlFor="wizard-pincode-input"
                  className="block text-[13px] font-medium text-[#57504B]"
                >
                  6-digit Indian Pincode (first digit 1–9)
                </label>
                <input
                  id="wizard-pincode-input"
                  type="text"
                  inputMode="numeric"
                  required
                  pattern="^[1-9][0-9]{5}$"
                  maxLength={6}
                  value={formData.pincode}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, pincode: e.target.value }));
                    if (error) setError('');
                  }}
                  placeholder="e.g. 676505"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'pincode-error-msg' : undefined}
                  className="w-full min-h-[52px] px-4 py-3 rounded-[16px] border border-[#C8BFB0] bg-[#FFFFFF]/80 text-[18px] tracking-[0.08em] tabular-nums text-[#2B2724] placeholder:text-[#57504B]/60 transition-colors duration-300 ease-out"
                />
                {error && (
                  <p
                    id="pincode-error-msg"
                    role="alert"
                    className="text-[14px] font-medium text-brand-maroon"
                  >
                    {error}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full min-h-[52px] inline-flex items-center justify-center px-6 py-3.5 bg-brand-maroon hover:bg-brand-maroon-dark text-[#FFFFFF] text-[15px] font-semibold leading-none rounded-[16px] shadow-[0_8px_32px_rgba(43,39,36,0.10)] transition-colors duration-300 ease-out cursor-pointer"
                >
                  Continue
                </button>
              </div>
            </form>
          )}

          {step === 6 && (
            <form onSubmit={handleContinueName} className="space-y-6" noValidate>
              <div>
                <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-2">
                  Your Details
                </p>
                <h2
                  id="quote-wizard-title"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                >
                  What is your name?
                </h2>
              </div>

              <div className="space-y-3">
                <label
                  htmlFor="wizard-name-input"
                  className="block text-[13px] font-medium text-[#57504B]"
                >
                  Full Name
                </label>
                <input
                  id="wizard-name-input"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, name: e.target.value }));
                    if (error) setError('');
                  }}
                  placeholder="Enter your name"
                  aria-invalid={Boolean(error)}
                  className="w-full min-h-[52px] px-4 py-3 rounded-[16px] border border-[#C8BFB0] bg-[#FFFFFF]/80 text-[16px] text-[#2B2724] placeholder:text-[#57504B]/60 transition-colors duration-300 ease-out"
                />
                {error && (
                  <p role="alert" className="text-[14px] font-medium text-brand-maroon">
                    {error}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full min-h-[52px] inline-flex items-center justify-center px-6 py-3.5 bg-brand-maroon hover:bg-brand-maroon-dark text-[#FFFFFF] text-[15px] font-semibold leading-none rounded-[16px] shadow-[0_8px_32px_rgba(43,39,36,0.10)] transition-colors duration-300 ease-out cursor-pointer"
                >
                  Review Quote Request
                </button>
              </div>
            </form>
          )}

          {step === 7 && (
            <div className="space-y-4">
              <div>
                <p className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] mb-1.5">
                  Review &amp; Send
                </p>
                <h2
                  id="quote-wizard-title"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                  className="font-display text-[24px] sm:text-[28px] leading-[1.18] font-normal text-[#2B2724] focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                >
                  Review your details
                </h2>
              </div>

              <dl className="divide-y divide-[#D9D2C5] border-t border-b border-[#D9D2C5] text-[15px]">
                {[
                  { label: 'Property', value: formData.property, targetStep: 1 },
                  { label: 'Roof', value: formData.roof, targetStep: 2 },
                  { label: 'Material', value: formData.material, targetStep: 3 },
                  { label: 'Area', value: `${formData.area} sq ft`, targetStep: 4 },
                  { label: 'Pincode', value: formData.pincode, targetStep: 5 },
                  { label: 'Name', value: formData.name, targetStep: 6 },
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
                      onClick={() => goToStep(row.targetStep)}
                      className="inline-flex items-center justify-center min-h-[40px] min-w-[56px] px-3.5 rounded-full text-[13px] font-semibold text-brand-maroon hover:text-brand-maroon-dark no-underline hover:underline decoration-brand-maroon underline-offset-4 cursor-pointer"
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
                <p className="text-[#2B2724] leading-[1.5]">{whatsappPreviewText}</p>
              </div>

              <div className="space-y-2.5">
                {/* Tiny replacement line directly above the Send on WhatsApp button */}
                <p className="text-[11px] leading-[1.5] text-[#57504B]">
                  By sending, you agree to our{' '}
                  <a
                    href="#privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      requestClose(() => {
                        onOpenPrivacy();
                      });
                    }}
                    className="text-brand-maroon hover:text-brand-maroon-dark no-underline hover:underline decoration-brand-maroon underline-offset-2 focus-visible:text-brand-maroon"
                  >
                    Privacy Notice
                  </a>
                  .
                </p>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[52px] px-6 py-3.5 bg-brand-maroon hover:bg-brand-maroon-dark text-[#FFFFFF] text-[16px] font-semibold leading-none rounded-[16px] shadow-[0_8px_32px_rgba(43,39,36,0.10)] transition-colors duration-300 ease-out flex items-center justify-center text-center"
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
    </div>
  );
};
