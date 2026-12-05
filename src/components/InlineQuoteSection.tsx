import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import {
  OptionCard,
  AreaCard,
  QuoteField,
  ReviewIcon,
  WhatsAppIcon,
  QuoteProgress,
  useStepMotion,
  usePreloadQuoteSwatches,
} from './quote/QuoteParts';

const INLINE_PROPERTY_OPTIONS: PropertyType[] = ['House', 'Commercial', 'Industrial'];
const INLINE_ROOF_OPTIONS: RoofType[] = ['Sloped', 'Flat', 'Not sure'];
const INLINE_MATERIAL_OPTIONS: MaterialInterest[] = ['Shingles', 'Stone-coated', 'Need guidance'];
const INLINE_TOTAL_STEPS = 7;

interface InlineQuoteSectionProps {
  /** Reports the current step, so the page can lock scrolling on mobile full screen */
  onStepChange: (step: number) => void;
  onOpenPrivacy: () => void;
  quoteWizardOpenRef: React.MutableRefObject<boolean>;
}

/**
 * SECTION 6: INLINE QUOTE WIZARD SECTION (05).
 * Split out of App so it loads in its own chunk (below the fold).
 */
export const InlineQuoteSection: React.FC<InlineQuoteSectionProps> = ({
  onStepChange,
  onOpenPrivacy: handleOpenPrivacy,
  quoteWizardOpenRef,
}) => {
  const quoteSectionRef = useRef<HTMLElement>(null);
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
  const inlineAdvanceTimerRef = useRef<number | null>(null);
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
    // direction is kept for call-site readability; motion reads it from the step change
    (nextStep: number, _direction: 'forward' | 'back' = 'forward') => {
      if (inlineAdvanceTimerRef.current !== null) {
        window.clearTimeout(inlineAdvanceTimerRef.current);
        inlineAdvanceTimerRef.current = null;
      }
      hasInteractedInlineRef.current = true;
      blurActiveElement();
      setInlineCurrentStepSelection(null);
      setInlineHoverReady(false);
    setInlineError('');
      setInlineStep(nextStep);
      if (inlineStepBodyRef.current) {
        inlineStepBodyRef.current.scrollTop = 0;
      }
    },
    [blurActiveElement]
  );

  const { dir: inlineStepDir, from: inlineStepFrom } = useStepMotion(inlineStep);
  usePreloadQuoteSwatches();

  useEffect(
    () => () => {
      if (inlineAdvanceTimerRef.current !== null) window.clearTimeout(inlineAdvanceTimerRef.current);
    },
    []
  );

  /** Show the tap as selected, then move on ~250ms later; a new tap or Back replaces it */
  const scheduleInlineAdvance = (nextStep: number) => {
    if (inlineAdvanceTimerRef.current !== null) window.clearTimeout(inlineAdvanceTimerRef.current);
    inlineAdvanceTimerRef.current = window.setTimeout(() => {
      inlineAdvanceTimerRef.current = null;
      goToInlineStep(nextStep, 'forward');
    }, 250);
  };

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
    onStepChange(inlineStep);
  }, [inlineStep, onStepChange]);

  useEffect(() => {
    if (inlineStep < 2) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && window.innerWidth < 640 && !quoteWizardOpenRef.current) {
        e.preventDefault();
        goToInlineStep(1, 'back');
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [inlineStep, goToInlineStep, quoteWizardOpenRef]);

  const handleInlineSelectProperty = (val: PropertyType) => {
    setInlineCurrentStepSelection(val);
    setInlineFormData((prev) => ({ ...prev, property: val }));
    scheduleInlineAdvance(2);
  };

  const handleInlineSelectRoof = (val: RoofType) => {
    setInlineCurrentStepSelection(val);
    setInlineFormData((prev) => ({ ...prev, roof: val }));
    scheduleInlineAdvance(3);
  };

  const handleInlineSelectMaterial = (val: MaterialInterest) => {
    setInlineCurrentStepSelection(val);
    setInlineFormData((prev) => ({ ...prev, material: val }));
    scheduleInlineAdvance(4);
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

  return (
    <section
      ref={quoteSectionRef}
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
      className={`py-16 sm:py-24 bg-warm-stone-subtle/55 border-b border-warm-stone overflow-hidden ${
        inlineHoverReady ? 'wizard-hover-ready' : ''
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-[20px] sm:px-6 lg:px-8">
        {inlineStep === 1 ? (
          <div key="inline-step-1" data-dir={inlineStepDir} className="quote-step space-y-8">
            <div data-reveal className="space-y-3">
              <span className="block text-[12px] uppercase tracking-[0.16em] font-semibold text-brand-maroon tabular-nums">
                GET YOUR QUOTE IN 1 MINUTE
              </span>
              <h2
                id="quote-section-heading"
                ref={inlineStepHeadingRef}
                tabIndex={-1}
                className="font-display text-[clamp(2rem,3.8vw,3.35rem)] leading-[1.1] font-normal text-text-main text-balance focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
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
              data-reveal-group
              className="grid grid-cols-3 gap-2.5 sm:gap-4"
            >
              {INLINE_PROPERTY_OPTIONS.map((option) => (
                <OptionCard
                  key={`opt-${option}`}
                  kind="property"
                  option={option}
                  selected={inlineCurrentStepSelection === option}
                  onSelect={() => handleInlineSelectProperty(option)}
                  mode="radio"
                />
              ))}
            </div>

            {/* Thin maroon progress line below, at 1/7 */}
            <QuoteProgress step={1} from={inlineStepFrom} total={INLINE_TOTAL_STEPS} className="quote-progress--thin" />
          </div>
        ) : (
          /* Steps 2 to 7: continues in place on desktop, full-screen sheet on mobile */
          <div
            role="region"
            aria-labelledby="quote-section-heading"
            className="glass-wizard-panel max-sm:fixed max-sm:inset-0 max-sm:h-[100dvh] max-sm:z-[70] max-sm:rounded-none sm:max-w-[680px] sm:mx-auto sm:rounded-[24px] flex flex-col overflow-hidden"
          >
            {/* Header bar with Back button and progress bar */}
            <div className="shrink-0">
              <div className="wizard-fluted-accent px-5 sm:px-6 py-3.5 max-sm:pt-[calc(14px+env(safe-area-inset-top,0px))] border-b border-warm-stone/70 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => goToInlineStep(inlineStep - 1, 'back')}
                    aria-label="Go to previous step"
                    className="glass-wizard-option relative inline-flex items-center justify-center h-[36px] min-w-[76px] px-4 rounded-full text-[13px] font-semibold leading-none text-text-main whitespace-nowrap cursor-pointer before:content-[''] before:absolute before:-inset-y-1 before:inset-x-0"
                  >
                    Back
                  </button>
                  <span className="inline-flex items-center justify-center h-[28px] px-3.5 rounded-full bg-brand-maroon text-[12px] uppercase tracking-[0.14em] font-semibold leading-none text-white tabular-nums whitespace-nowrap">
                    Step 0{inlineStep} of 0{INLINE_TOTAL_STEPS}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => goToInlineStep(1, 'back')}
                  aria-label="Close quote wizard"
                  className="glass-wizard-option relative sm:hidden inline-flex items-center justify-center h-[36px] min-w-[76px] px-4 rounded-full text-[13px] font-semibold leading-none text-text-main whitespace-nowrap cursor-pointer before:content-[''] before:absolute before:-inset-y-1 before:inset-x-0"
                >
                  Close
                </button>
              </div>

              {/* Thin maroon progress bar */}
              <QuoteProgress step={inlineStep} from={inlineStepFrom} total={INLINE_TOTAL_STEPS} />
            </div>

            {/* Step Body (Steps 2 to 7) with smooth slide transition */}
            <div
              ref={inlineStepBodyRef}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-6 sm:p-8"
            >
              <div key={`inline-step-${inlineStep}`} data-dir={inlineStepDir} className="quote-step min-h-full flex flex-col justify-center">
              {inlineStep === 2 && (
                <div className="space-y-6">
                  <div>
                    <p className="text-[12px] uppercase tracking-[0.14em] text-text-muted mb-2">
                      Roof Structure
                    </p>
                    <h2
                      id="quote-section-heading"
                      ref={inlineStepHeadingRef}
                      tabIndex={-1}
                      className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-text-main focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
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
                    className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-2"
                  >
                    {INLINE_ROOF_OPTIONS.map((option) => (
                      <OptionCard
                        key={`opt-${option}`}
                        kind="roof"
                        option={option}
                        selected={inlineCurrentStepSelection === option}
                        onSelect={() => handleInlineSelectRoof(option)}
                        mode="radio"
                      />
                    ))}
                  </div>
                </div>
              )}

              {inlineStep === 3 && (
                <div className="space-y-6">
                  <div>
                    <p className="text-[12px] uppercase tracking-[0.14em] text-text-muted mb-2">
                      Material Interest
                    </p>
                    <h2
                      id="quote-section-heading"
                      ref={inlineStepHeadingRef}
                      tabIndex={-1}
                      className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-text-main focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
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
                    className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-2"
                  >
                    {INLINE_MATERIAL_OPTIONS.map((option) => (
                      <OptionCard
                        key={`opt-${option}`}
                        kind="material"
                        option={option}
                        selected={inlineCurrentStepSelection === option}
                        onSelect={() => handleInlineSelectMaterial(option)}
                        mode="radio"
                      />
                    ))}
                  </div>
                </div>
              )}

              {inlineStep === 4 && (
                <form onSubmit={handleInlineContinueArea} className="space-y-6" noValidate>
                  <div>
                    <p className="text-[12px] uppercase tracking-[0.14em] text-text-muted mb-2">
                      Approximate Area
                    </p>
                    <h2
                      id="quote-section-heading"
                      ref={inlineStepHeadingRef}
                      tabIndex={-1}
                      className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-text-main focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                    >
                      Approximate roof area in sq ft
                    </h2>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="inline-wizard-area-input"
                        className="block text-[13px] font-medium text-text-muted mb-2"
                      >
                        Enter area in sq ft (or select a quick range below)
                      </label>
                      <QuoteField icon="area">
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
                        className="quote-input"
                      />
                      </QuoteField>
                    </div>

                    <div>
                      <span className="block text-[12px] uppercase tracking-[0.12em] text-text-muted mb-2.5">
                        Quick-range selection (sq ft)
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        {QUICK_AREA_RANGES.map((range, index) => (
                          <AreaCard
                            key={`area-${range}`}
                            range={range}
                            index={index}
                            active={inlineCurrentStepSelection === range}
                            onSelect={() => {
                              setInlineCurrentStepSelection(range);
                              setInlineFormData((prev) => ({ ...prev, area: range }));
                              setInlineError('');
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    {inlineError && (
                      <p role="alert" className="text-[14px] font-medium text-brand-maroon">
                        {inlineError}
                      </p>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full min-h-[52px] inline-flex items-center justify-center px-6 py-3.5 bg-brand-maroon hover:bg-brand-maroon-dark text-white text-[15px] font-semibold leading-none rounded-[16px] transition-colors duration-300 ease-out cursor-pointer"
                    >
                      Continue
                    </button>
                  </div>
                </form>
              )}

              {inlineStep === 5 && (
                <form onSubmit={handleInlineContinuePincode} className="space-y-6" noValidate>
                  <div>
                    <p className="text-[12px] uppercase tracking-[0.14em] text-text-muted mb-2">
                      Property Location
                    </p>
                    <h2
                      id="quote-section-heading"
                      ref={inlineStepHeadingRef}
                      tabIndex={-1}
                      className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-text-main focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                    >
                      What is the 6-digit property pincode?
                    </h2>
                  </div>

                  <div className="space-y-3">
                    <label
                      htmlFor="inline-wizard-pincode-input"
                      className="block text-[13px] font-medium text-text-muted"
                    >
                      6-digit Indian Pincode (first digit 1–9)
                    </label>
                    <QuoteField icon="pincode">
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
                      className="quote-input text-[18px] tracking-[0.08em] tabular-nums"
                    />
                    </QuoteField>
                    {inlineError && (
                      <p
                        id="inline-pincode-error-msg"
                        role="alert"
                        className="text-[14px] font-medium text-brand-maroon"
                      >
                        {inlineError}
                      </p>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full min-h-[52px] inline-flex items-center justify-center px-6 py-3.5 bg-brand-maroon hover:bg-brand-maroon-dark text-white text-[15px] font-semibold leading-none rounded-[16px] transition-colors duration-300 ease-out cursor-pointer"
                    >
                      Continue
                    </button>
                  </div>
                </form>
              )}

              {inlineStep === 6 && (
                <form onSubmit={handleInlineContinueName} className="space-y-6" noValidate>
                  <div>
                    <p className="text-[12px] uppercase tracking-[0.14em] text-text-muted mb-2">
                      Your Details
                    </p>
                    <h2
                      id="quote-section-heading"
                      ref={inlineStepHeadingRef}
                      tabIndex={-1}
                      className="font-display text-[26px] sm:text-[32px] leading-[1.18] font-normal text-text-main focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                    >
                      What is your name?
                    </h2>
                  </div>

                  <div className="space-y-3">
                    <label
                      htmlFor="inline-wizard-name-input"
                      className="block text-[13px] font-medium text-text-muted"
                    >
                      Full Name
                    </label>
                    <QuoteField icon="name">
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
                      className="quote-input"
                    />
                    </QuoteField>
                    {inlineError && (
                      <p role="alert" className="text-[14px] font-medium text-brand-maroon">
                        {inlineError}
                      </p>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full min-h-[52px] inline-flex items-center justify-center px-6 py-3.5 bg-brand-maroon hover:bg-brand-maroon-dark text-white text-[15px] font-semibold leading-none rounded-[16px] transition-colors duration-300 ease-out cursor-pointer"
                    >
                      Review Quote Request
                    </button>
                  </div>
                </form>
              )}

              {inlineStep === 7 && (
                <div className="space-y-4">
                  <div>
                    <p className="text-[12px] uppercase tracking-[0.14em] text-text-muted mb-1.5">
                      Review &amp; Send
                    </p>
                    <h2
                      id="quote-section-heading"
                      ref={inlineStepHeadingRef}
                      tabIndex={-1}
                      className="font-display text-[24px] sm:text-[28px] leading-[1.18] font-normal text-text-main focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-maroon"
                    >
                      Review your details
                    </h2>
                  </div>

                  <dl className="quote-review text-[15px]">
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
                        <div className="flex flex-1 items-center gap-3 min-w-0">
                          <ReviewIcon label={row.label} data={inlineFormData} />
                          <div className="flex-1 min-w-0">
                            <dt className="text-[12px] uppercase tracking-[0.1em] text-text-muted">
                              {row.label}
                            </dt>
                            <dd className="font-semibold text-text-main break-words">{row.value}</dd>
                            </div>
                          </div>
                        <button
                          type="button"
                          onClick={() => goToInlineStep(row.targetStep, 'back')}
                          className="inline-flex items-center justify-center min-h-[40px] min-w-[56px] px-3.5 rounded-full text-[13px] font-semibold text-brand-maroon hover:text-brand-maroon-dark no-underline hover:underline decoration-brand-maroon underline-offset-4 cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    ))}
                  </dl>

                  {/* Preview of the exact message */}
                  <div className="p-3.5 rounded-[16px] bg-white/70 border border-warm-stone text-[13px] text-text-muted">
                    <span className="block text-[11px] uppercase tracking-[0.1em] font-semibold text-text-main mb-1">
                      Ready WhatsApp Message:
                    </span>
                    <p className="text-text-main leading-[1.5]">{inlineWhatsappPreviewText}</p>
                  </div>

                  {/* Consent line above the button */}
                  <p className="text-[13px] leading-[1.6] text-text-muted">
                    By tapping Send, you agree to share these details with Lamdec Roofings on WhatsApp so we can prepare your quote.{' '}
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== 'undefined' && window.innerWidth < 640) {
                          goToInlineStep(1, 'back');
                        }
                        handleOpenPrivacy();
                      }}
                      className="text-brand-maroon hover:text-brand-maroon-dark font-semibold no-underline hover:underline decoration-brand-maroon underline-offset-4 cursor-pointer"
                    >
                      See our Privacy page.
                    </button>
                  </p>

                  <div className="space-y-2.5">
                    <a
                      href={inlineWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[52px] px-6 py-3.5 bg-brand-maroon hover:bg-brand-maroon-dark text-white text-[16px] font-semibold leading-none rounded-[16px] transition-colors duration-300 ease-out flex items-center justify-center gap-2.5 text-center"
                    >
                      <WhatsAppIcon />
                      Send on WhatsApp
                    </a>

                    <p className="text-[13px] text-center text-text-muted">
                      WhatsApp will open with your message ready. Tap Send to share it with us.
                    </p>
                  </div>
                </div>
              )}
              </div>
            </div>

            {/* Quiet footer inside wizard */}
            <div className="shrink-0 px-6 py-3.5 bg-warm-stone-subtle border-t border-warm-stone/70 flex items-center justify-between text-[12px] text-text-muted">
              <span>Lamdec Roofings &middot; +91 73061 56061</span>
              <span>Direct WhatsApp enquiry</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
