import React, { useState, useLayoutEffect, useRef, useCallback } from 'react';
import {
  SHINGLES_BRANDS,
  SHINGLES_BENEFITS,
  STONE_COATED_BRANDS,
  STONE_COATED_PATTERNS,
  STONE_COATED_BENEFITS,
  STONE_COATED_NOTE,
} from '../utils/quoteLogic';
import { PhotoPlaceholder } from './PhotoPlaceholder';
import { placePill } from '../animation/segmentedPill';
import { useRightwardSlideshow } from '../utils/useRightwardSlideshow';

type MaterialTab = 'shingles' | 'stone-coated';

const STONE_COATED_PATTERN_SIZES =
  '(min-width: 1200px) 544px, (min-width: 768px) calc(50vw - 44px), calc(100vw - 40px)';

interface StoneCoatedPatternSlide {
  id: number;
  label?: string;
  alt: string;
  src: string;
  webpSrcSet?: string;
  jpegSrcSet?: string;
  sizes?: string;
  width: number;
  height: number;
}

const STONE_COATED_SHAKE_VARIANT_SLIDES: StoneCoatedPatternSlide[] = [
  {
    id: 1,
    alt: 'Stone-coated shake variant — Dual Grey',
    src: '/images/stone-shake-1-1280.jpg',
    webpSrcSet: '/images/stone-shake-1-900.webp 900w, /images/stone-shake-1-1280.webp 1280w',
    jpegSrcSet: '/images/stone-shake-1-900.jpg 900w, /images/stone-shake-1-1280.jpg 1280w',
    sizes: STONE_COATED_PATTERN_SIZES,
    width: 1280,
    height: 906,
  },
  {
    id: 2,
    alt: 'Stone-coated shake variant — Dual Red',
    src: '/images/stone-shake-2-1280.jpg',
    webpSrcSet: '/images/stone-shake-2-900.webp 900w, /images/stone-shake-2-1280.webp 1280w',
    jpegSrcSet: '/images/stone-shake-2-900.jpg 900w, /images/stone-shake-2-1280.jpg 1280w',
    sizes: STONE_COATED_PATTERN_SIZES,
    width: 1280,
    height: 906,
  },
  {
    id: 3,
    alt: 'Stone-coated shake variant — Dual Brown',
    src: '/images/stone-shake-3-1280.jpg',
    webpSrcSet: '/images/stone-shake-3-900.webp 900w, /images/stone-shake-3-1280.webp 1280w',
    jpegSrcSet: '/images/stone-shake-3-900.jpg 900w, /images/stone-shake-3-1280.jpg 1280w',
    sizes: STONE_COATED_PATTERN_SIZES,
    width: 1280,
    height: 906,
  },
];

const STONE_COATED_SHINGLES_VARIANT_SLIDES: StoneCoatedPatternSlide[] = [
  {
    id: 1,
    alt: 'Stone-coated shingles variant — Emerald Green',
    src: '/images/stone-shingles-1-1023.jpg',
    webpSrcSet: '/images/stone-shingles-1-900.webp 900w, /images/stone-shingles-1-1023.webp 1023w',
    jpegSrcSet: '/images/stone-shingles-1-900.jpg 900w, /images/stone-shingles-1-1023.jpg 1023w',
    sizes: STONE_COATED_PATTERN_SIZES,
    width: 1023,
    height: 1280,
  },
  {
    id: 2,
    alt: 'Stone-coated shingles variant — Dual Brown',
    src: '/images/stone-shingles-2-1023.jpg',
    webpSrcSet: '/images/stone-shingles-2-900.webp 900w, /images/stone-shingles-2-1023.webp 1023w',
    jpegSrcSet: '/images/stone-shingles-2-900.jpg 900w, /images/stone-shingles-2-1023.jpg 1023w',
    sizes: STONE_COATED_PATTERN_SIZES,
    width: 1023,
    height: 1280,
  },
  {
    id: 3,
    alt: 'Stone-coated shingles variant — Monaco Red',
    src: '/images/stone-shingles-3-1023.jpg',
    webpSrcSet: '/images/stone-shingles-3-900.webp 900w, /images/stone-shingles-3-1023.webp 1023w',
    jpegSrcSet: '/images/stone-shingles-3-900.jpg 900w, /images/stone-shingles-3-1023.jpg 1023w',
    sizes: STONE_COATED_PATTERN_SIZES,
    width: 1023,
    height: 1280,
  },
  {
    id: 4,
    alt: 'Stone-coated shingles variant — Atlantic Blue',
    src: '/images/stone-shingles-4-1023.jpg',
    webpSrcSet: '/images/stone-shingles-4-900.webp 900w, /images/stone-shingles-4-1023.webp 1023w',
    jpegSrcSet: '/images/stone-shingles-4-900.jpg 900w, /images/stone-shingles-4-1023.jpg 1023w',
    sizes: STONE_COATED_PATTERN_SIZES,
    width: 1023,
    height: 1280,
  },
  {
    id: 5,
    alt: 'Stone-coated shingles variant — Granite Black',
    src: '/images/stone-shingles-5-1023.jpg',
    webpSrcSet: '/images/stone-shingles-5-900.webp 900w, /images/stone-shingles-5-1023.webp 1023w',
    jpegSrcSet: '/images/stone-shingles-5-900.jpg 900w, /images/stone-shingles-5-1023.jpg 1023w',
    sizes: STONE_COATED_PATTERN_SIZES,
    width: 1023,
    height: 1280,
  },
];

const STONE_COATED_PATTERN_CONFIG: Record<
  'shake' | 'shingles',
  {
    staggerOffsetMs: number;
    slides: StoneCoatedPatternSlide[];
    containImage?: boolean;
  }
> = {
  shake: {
    staggerOffsetMs: 250,
    slides: STONE_COATED_SHAKE_VARIANT_SLIDES,
    containImage: true,
  },
  shingles: {
    staggerOffsetMs: 1850,
    slides: STONE_COATED_SHINGLES_VARIANT_SLIDES,
    containImage: true,
  },
};

interface StoneCoatedPatternSlideshowProps {
  patternId: string;
  patternName: 'Shake' | 'Shingles';
  slides: StoneCoatedPatternSlide[];
  staggerOffsetMs: number;
  isActiveTab: boolean;
  containImage?: boolean;
}

const StoneCoatedPatternSlideshow: React.FC<StoneCoatedPatternSlideshowProps> = React.memo(
  ({
    patternId,
    patternName,
    slides,
    staggerOffsetMs,
    isActiveTab,
    containImage = false,
  }) => {
    const labelRef = useRef<HTMLSpanElement>(null);
    const liveRegionRef = useRef<HTMLDivElement>(null);
    const hasPlaceholderLabel = Boolean(slides[0]?.label);

    const handleSlideActivated = useCallback(
      (index: number) => {
        const slide = slides[index];
        if (!slide) return;
        if (labelRef.current && slide.label) {
          labelRef.current.textContent = slide.label;
        }
        if (liveRegionRef.current) {
          liveRegionRef.current.textContent = slide.label ?? slide.alt;
        }
      },
      [slides]
    );

    const {
      containerRef,
      imgRefs,
      indicatorBtnRefs,
      indicatorLineRefs,
      markSlideLoadedAndDecoded,
      handleSlideImageError,
      selectSlide,
      advanceNextOnTap,
      handlePointerDown,
      handlePointerMove,
      handlePointerUp,
      handlePointerCancel,
      handlePointerLeave,
      handleContextMenu,
    } = useRightwardSlideshow({
      slides,
      preloadGroup: 'materials',
      preloadSubPriorityOffset: patternId === 'shake' ? 10 : 15,
      slideCount: slides.length,
      staggerOffsetMs,
      activeSlideClass: 'hero-slide--active',
      underSlideClass: 'hero-slide--under',
      activeIndicatorClass: 'service-indicator-line--active',
      eagerFirstSlide: false,
      isActiveTab,
      onSlideActivated: handleSlideActivated,
    });

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          advanceNextOnTap();
        }
      },
      [advanceNextOnTap]
    );

    return (
      <div className="material-pattern-reveal w-full">
        <div className="soft-shadow-host">
        <div
          ref={containerRef}
          role="region"
          aria-roledescription="carousel"
          aria-label={`Stone-coated ${patternName.toLowerCase()} variants slideshow`}
          tabIndex={isActiveTab ? 0 : -1}
          data-testid={`stone-coated-pattern-slot-${patternId}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerLeave}
          onContextMenu={handleContextMenu}
          onKeyDown={handleKeyDown}
          className={`material-pattern-slideshow-slot photo-skeleton-host${
            containImage ? ' material-pattern-slideshow-slot--contain' : ''
          }`}
        >
          <div data-reveal-media className="absolute inset-0 z-[2] w-full h-full pointer-events-none">
          {slides.map((slide, index) => {
            const isFirst = index === 0;
            const slideImgClass = `hero-slide-img object-center${
              containImage ? ' slideshow-img--contain' : ''
            }${isFirst ? ' hero-slide--active' : ''}`;
            return (
              <picture key={slide.id} className="contents">
                {slide.webpSrcSet && (
                  <source
                    type="image/webp"
                    sizes={slide.sizes}
                  />
                )}
                {slide.jpegSrcSet && (
                  <source
                    type="image/jpeg"
                    sizes={slide.sizes}
                  />
                )}
                <img
                  ref={(el) => {
                    imgRefs.current[index] = el;
                  }}
                  sizes={slide.sizes}
                  alt={slide.alt}
                  width={slide.width}
                  height={slide.height}
                  decoding="async"
                  draggable={false}
                  onLoad={(e) => {
                    markSlideLoadedAndDecoded(index, e.currentTarget);
                  }}
                  onError={(e) => {
                    handleSlideImageError(index, e.currentTarget);
                  }}
                  className={slideImgClass}
                />
              </picture>
            );
          })}
          </div>

          <div ref={liveRegionRef} className="sr-only" aria-live="polite">
            {slides[0].label ?? slides[0].alt}
          </div>

          {hasPlaceholderLabel && (
            <div
              data-slideshow-ignore-tap="true"
              className="absolute top-5 left-5 right-5 sm:top-6 sm:left-6 sm:right-6 z-10 pointer-events-none flex items-start"
            >
              <span
                ref={labelRef}
                data-testid={`stone-coated-pattern-label-${patternId}`}
                className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-main bg-white/85 px-3 py-1 rounded-[16px] border border-white/60"
              >
                {slides[0].label}
              </span>
            </div>
          )}
        </div>
        </div>

        <div
          role="group"
          data-slideshow-ignore-tap="true"
          data-testid={`stone-coated-pattern-indicators-${patternId}`}
          aria-label={`Stone-coated ${patternName.toLowerCase()} variants`}
          className="mt-3 flex items-center justify-center gap-[6px]"
        >
          {slides.map((slide, index) => {
            const isFirst = index === 0;
            return (
              <button
                key={slide.id}
                ref={(el) => {
                  indicatorBtnRefs.current[index] = el;
                }}
                type="button"
                tabIndex={isActiveTab ? 0 : -1}
                data-testid={`stone-coated-pattern-indicator-${patternId}-${index}`}
                onClick={(e) => selectSlide(index, e)}
                aria-label={`Show ${slide.alt}`}
                aria-current={isFirst ? 'true' : undefined}
                className="slide-dot-hit py-2 px-0 bg-transparent border-0 cursor-pointer flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-maroon"
              >
                <span
                  ref={(el) => {
                    indicatorLineRefs.current[index] = el;
                  }}
                  className={`service-indicator-line ${
                    isFirst ? 'service-indicator-line--active' : ''
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    );
  }
);

interface MaterialsTabBarProps {
  onRequestSwitch: (nextTab: MaterialTab) => boolean;
}

/**
 * Memoized Segmented Tab Bar that NEVER re-renders or remounts on tab switch.
 * - Backdrop blur sits on a dedicated static background layer (.materials-segmented-bg).
 * - One always-mounted sliding white pill (.materials-segmented-pill) positioned via
 *   transform: translateX(...) translateZ(0) and width, measured from button refs on mount,
 *   resize, and font load (initial position set with no transition).
 */
const MaterialsTabBar: React.FC<MaterialsTabBarProps> = React.memo(
  ({ onRequestSwitch }) => {
    const activeTabRef = useRef<MaterialTab>('shingles');
    const shinglesTabRef = useRef<HTMLButtonElement>(null);
    const stoneTabRef = useRef<HTMLButtonElement>(null);
    const pillRef = useRef<HTMLSpanElement>(null);

    // Pill: transform-only CSS transition (280ms), see placePill
    const updatePillPosition = useCallback((tab: MaterialTab, animate: boolean) => {
      const targetBtn = tab === 'shingles' ? shinglesTabRef.current : stoneTabRef.current;
      const pillEl = pillRef.current;
      const baseBtn = shinglesTabRef.current;
      if (!targetBtn || !pillEl || !baseBtn) return;
      placePill(pillEl, targetBtn, baseBtn, animate);
    }, []);

    // Measure on mount (before paint), on window resize, and after fonts load
    useLayoutEffect(() => {
      updatePillPosition(activeTabRef.current, false);

      let rafId = 0;
      let lastWidth = window.innerWidth;
      const handleResize = () => {
        const w = window.innerWidth;
        if (w === lastWidth) return;
        lastWidth = w;
        if (rafId) return;
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          updatePillPosition(activeTabRef.current, false);
        });
      };

      window.addEventListener('resize', handleResize, { passive: true });

      let cancelled = false;
      if (typeof document !== 'undefined' && 'fonts' in document && document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (!cancelled) {
            updatePillPosition(activeTabRef.current, false);
          }
        });
      }

      return () => {
        cancelled = true;
        if (rafId) window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', handleResize);
      };
    }, [updatePillPosition]);

    const triggerTabSwitch = useCallback(
      (nextTab: MaterialTab, moveFocus: boolean) => {
        if (nextTab === activeTabRef.current) return;

        // Tell the section to show the new panel
        const didStart = onRequestSwitch(nextTab);
        if (!didStart) return;

        activeTabRef.current = nextTab;

        const shinglesBtn = shinglesTabRef.current;
        const stoneBtn = stoneTabRef.current;
        const isShingles = nextTab === 'shingles';

        if (shinglesBtn) {
          shinglesBtn.setAttribute('aria-selected', isShingles ? 'true' : 'false');
          shinglesBtn.tabIndex = isShingles ? 0 : -1;
          shinglesBtn.classList.toggle('materials-tab-btn--active', isShingles);
          shinglesBtn.classList.toggle('materials-tab-btn--inactive', !isShingles);
        }

        if (stoneBtn) {
          stoneBtn.setAttribute('aria-selected', !isShingles ? 'true' : 'false');
          stoneBtn.tabIndex = !isShingles ? 0 : -1;
          stoneBtn.classList.toggle('materials-tab-btn--active', !isShingles);
          stoneBtn.classList.toggle('materials-tab-btn--inactive', isShingles);
        }

        updatePillPosition(nextTab, true);

        if (moveFocus) {
          if (isShingles) {
            shinglesBtn?.focus();
          } else {
            stoneBtn?.focus();
          }
        }
      },
      [onRequestSwitch, updatePillPosition]
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next: MaterialTab =
            activeTabRef.current === 'shingles' ? 'stone-coated' : 'shingles';
          triggerTabSwitch(next, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          triggerTabSwitch('shingles', true);
        } else if (e.key === 'End') {
          e.preventDefault();
          triggerTabSwitch('stone-coated', true);
        }
      },
      [triggerTabSwitch]
    );

    return (
      <div
        role="tablist"
        aria-label="Roofing material categories"
        onKeyDown={handleKeyDown}
        className="materials-segmented-control mx-auto"
      >
        {/* Static background layer: never animated, transitioned, or opacity-changed */}
        <div aria-hidden="true" className="materials-segmented-bg" />

        {/* Single always-mounted sliding white pill */}
        <span
          ref={pillRef}
          aria-hidden="true"
          className="materials-segmented-pill"
        />

        <button
          ref={shinglesTabRef}
          id="tab-shingles"
          role="tab"
          type="button"
          aria-selected={true}
          aria-controls="panel-shingles"
          tabIndex={0}
          onClick={() => triggerTabSwitch('shingles', false)}
          className="materials-tab-btn materials-tab-btn--active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-maroon"
        >
          Shingles
        </button>

        <button
          ref={stoneTabRef}
          id="tab-stone-coated"
          role="tab"
          type="button"
          aria-selected={false}
          aria-controls="panel-stone-coated"
          tabIndex={-1}
          onClick={() => triggerTabSwitch('stone-coated', false)}
          className="materials-tab-btn materials-tab-btn--inactive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-maroon"
        >
          Stone-coated
        </button>
      </div>
    );
  },
  () => true
);

/**
 * SECTION 3: MATERIALS (two tabs: "Shingles" and "Stone-coated")
 */
export const MaterialsSection: React.FC = () => {
  const [displayedTab, setDisplayedTab] = useState<MaterialTab>('shingles');
  const sectionRef = useRef<HTMLElement>(null);

  // Both panels stay mounted and stacked (.tab-stack); CSS transitions do the swap
  const handleRequestSwitch = useCallback((nextTab: MaterialTab): boolean => {
    setDisplayedTab(nextTab);
    return true;
  }, []);

  const isShinglesActive = displayedTab === 'shingles';
  const isStoneActive = displayedTab === 'stone-coated';

  return (
    <section
      id="materials"
      ref={sectionRef}
      aria-labelledby="materials-heading"
      className="pt-16 pb-12 md:py-24 bg-warm-stone-subtle border-b border-warm-stone overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-[20px] sm:px-6 lg:px-8">
        {/* Static Editorial Header + Never-Remounting Segmented Tab Bar */}
        <div className="flex flex-col items-center text-center gap-8 pb-10 border-b border-warm-stone">
          <div data-reveal className="w-full flex flex-col items-start text-left">
            <span className="block text-[12px] uppercase tracking-[0.16em] font-semibold text-brand-maroon tabular-nums mb-3">
              Materials
            </span>
            <h2
              id="materials-heading"
              className="font-display text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.12] font-normal text-text-main text-balance"
            >
              Roofing materials selected for South Indian weather.
            </h2>
          </div>

          <MaterialsTabBar onRequestSwitch={handleRequestSwitch} />
        </div>

        {/* Content Panels below the tab bar: both mounted, stacked in one grid cell */}
        <div className="tab-stack">
          <div
            id="panel-shingles"
            role="tabpanel"
            aria-labelledby="tab-shingles"
            aria-hidden={!isShinglesActive}
            inert={!isShinglesActive}
            data-active={isShinglesActive ? 'true' : 'false'}
            className="tab-pane tab-pane--start relative pt-12 md:pt-16"
          >
            <div className="space-y-10 md:space-y-20">
              {/* Available Brands header (matching Stone-coated tab style) */}
              <div className="material-stagger-item grid grid-cols-1 lg:grid-cols-12 gap-8 items-baseline pb-12 border-b border-warm-stone">
                <div className="lg:col-span-4">
                  <span className="text-[12px] uppercase tracking-[0.14em] font-semibold text-text-muted">
                    Available Brands
                  </span>
                </div>
                <div className="lg:col-span-8 flex flex-wrap items-baseline gap-x-12 gap-y-4">
                  {SHINGLES_BRANDS.map((brand) => (
                    <span
                      key={brand.id}
                      className="font-display text-[28px] sm:text-[34px] leading-[1.15] text-text-main"
                    >
                      {brand.origin ? `${brand.name} (${brand.origin})` : brand.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-10 md:space-y-24">
                {SHINGLES_BRANDS.map((brand, index) => {
                  const isPhotoLeftDesktop = index % 2 === 1;
                  return (
                    <article
                      key={brand.id}
                      className={`material-brand-article grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 lg:gap-12 items-start ${
                        index > 0 ? 'pt-10 md:pt-20 border-t border-warm-stone' : ''
                      }`}
                    >
                    <div
                      data-reveal
                      className={`material-brand-text material-stagger-item lg:col-span-4 space-y-3 ${
                        isPhotoLeftDesktop ? 'lg:order-2' : 'lg:order-1'
                      }`}
                    >
                      <span className="text-[12px] uppercase tracking-[0.14em] text-text-muted tabular-nums block">
                        0{index + 1}
                      </span>
                      <h3 className="font-display text-[30px] sm:text-[36px] leading-[1.15] font-normal text-text-main">
                        {brand.name}
                        {brand.origin ? (
                          <>
                            {' '}
                            <span className="block text-[16px] font-body font-normal text-text-muted mt-1">
                              ({brand.origin})
                            </span>
                          </>
                        ) : null}
                      </h3>
                    </div>

                    <div
                      className={`soft-shadow-host lg:col-span-8 ${
                        isPhotoLeftDesktop ? 'lg:order-1' : 'lg:order-2'
                      }`}
                    >
                      <PhotoPlaceholder
                        label={brand.photoLabel}
                        alt={brand.photoAlt}
                        src={brand.photoSrc}
                        webpSrcSet={brand.photoWebpSrcSet}
                        jpegSrcSet={brand.photoJpegSrcSet}
                        sizes={brand.photoSizes}
                        width={brand.photoWidth}
                        height={brand.photoHeight}
                        objectPositionClass={brand.photoObjectPositionClass}
                        aspectRatio={brand.aspectRatio}
                        preloadGroup="materials"
                        preloadSubPriority={index}
                      >
                        {brand.highlights.length > 0 && (
                          <div data-reveal className="material-highlight-overlay bg-white/90 backdrop-blur-[8px] border border-white/60 shadow-[0_8px_32px_rgba(43,39,36,0.10)] rounded-[16px] p-5 sm:p-6 max-w-xl">
                            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-text-muted mb-2">
                              Key Highlights
                            </p>
                            <ul className="space-y-2">
                              {brand.highlights.map((hl, i) => (
                                <li
                                  key={i}
                                  className="text-[15px] sm:text-[16px] leading-[1.55] font-medium text-brand-maroon"
                                >
                                  {hl}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </PhotoPlaceholder>
                    </div>
                  </article>
                );
              })}
              </div>

              {/* Three headline benefits in a clean typographic list (matching Stone-coated tab) */}
              <div className="material-stagger-item pt-10 md:pt-12 border-t border-warm-stone grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
                <div className="lg:col-span-4">
                  <h3 className="font-display text-[24px] sm:text-[28px] font-normal text-text-main">
                    Headline Benefits
                  </h3>
                </div>
                <div className="lg:col-span-8">
                  <ol className="divide-y divide-warm-stone border-t border-b border-warm-stone">
                    {SHINGLES_BENEFITS.map((benefit, idx) => (
                      <li
                        key={benefit}
                        className="material-stagger-item py-5 flex items-baseline gap-6 text-[17px] sm:text-[19px] text-text-main"
                      >
                        <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-text-muted tabular-nums shrink-0">
                          0{idx + 1}
                        </span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>

          <div
            id="panel-stone-coated"
            role="tabpanel"
            aria-labelledby="tab-stone-coated"
            aria-hidden={!isStoneActive}
            inert={!isStoneActive}
            data-active={isStoneActive ? 'true' : 'false'}
            className="tab-pane tab-pane--end relative pt-12 md:pt-16"
          >
            <div className="space-y-10 md:space-y-20">
              {/* Brands header (text names only, no origin claim, no brand logos) */}
              <div className="material-stagger-item grid grid-cols-1 lg:grid-cols-12 gap-8 items-baseline pb-12 border-b border-warm-stone">
                <div className="lg:col-span-4">
                  <span className="text-[12px] uppercase tracking-[0.14em] font-semibold text-text-muted">
                    Available Brands
                  </span>
                </div>
                <div className="lg:col-span-8 flex flex-wrap items-baseline gap-x-12 gap-y-4">
                  {STONE_COATED_BRANDS.map((brandName) => (
                    <span
                      key={brandName}
                      className="font-display text-[28px] sm:text-[34px] leading-[1.15] text-text-main"
                    >
                      {brandName}
                    </span>
                  ))}
                </div>
              </div>

              {/* Two patterns with photo placeholders: Shake and Shingles */}
              <div>
                <span className="material-stagger-item block text-[12px] uppercase tracking-[0.14em] font-semibold text-text-muted mb-8">
                  Patterns
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-12">
                  {STONE_COATED_PATTERNS.map((pattern) => {
                    const config =
                      STONE_COATED_PATTERN_CONFIG[
                        pattern.id as 'shake' | 'shingles'
                      ];
                    return (
                      <div
                        key={pattern.id}
                        className="space-y-4"
                      >
                        <h3 className="material-stagger-item font-display text-[24px] sm:text-[28px] font-normal text-text-main">
                          {pattern.name}
                        </h3>
                        <StoneCoatedPatternSlideshow
                          patternId={pattern.id}
                          patternName={pattern.name}
                          slides={config.slides}
                          staggerOffsetMs={config.staggerOffsetMs}
                          isActiveTab={displayedTab === 'stone-coated'}
                          containImage={config.containImage}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Four headline benefits in a clean typographic list + small note */}
              <div className="material-stagger-item pt-10 md:pt-12 border-t border-warm-stone grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
                <div className="lg:col-span-4">
                  <h3 className="font-display text-[24px] sm:text-[28px] font-normal text-text-main">
                    Headline Benefits
                  </h3>
                </div>
                <div className="lg:col-span-8">
                  <ol className="divide-y divide-warm-stone border-t border-b border-warm-stone">
                    {STONE_COATED_BENEFITS.map((benefit, idx) => (
                      <li
                        key={benefit}
                        className="material-stagger-item py-5 flex items-baseline gap-6 text-[17px] sm:text-[19px] text-text-main"
                      >
                        <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-text-muted tabular-nums shrink-0">
                          0{idx + 1}
                        </span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-5 text-[14px] text-text-muted">
                    {STONE_COATED_NOTE}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
