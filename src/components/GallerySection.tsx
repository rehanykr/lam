import React, { useState, useLayoutEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRightwardSlideshow } from '../utils/useRightwardSlideshow';
import { isReducedMotionPreferred } from '../utils/usePhotoEffects';

gsap.registerPlugin(ScrollTrigger);

type GalleryTab = 'sloped' | 'flat';

interface GalleryTabBarProps {
  onRequestSwitch: (nextTab: GalleryTab) => boolean;
}

/**
 * Memoized Segmented Tab Bar for Our Work ("Sloped Roofs" and "Flat Roofs").
 * - Never re-renders or remounts on tab switch.
 * - Backdrop blur sits on a dedicated static background layer (.our-work-segmented-bg).
 * - One always-mounted sliding white pill (.our-work-segmented-pill) positioned via
 *   transform: translateX(...) translateZ(0) and width, measured from button refs on mount,
 *   resize, and after fonts load (initial position set with no transition).
 */
const GalleryTabBar: React.FC<GalleryTabBarProps> = React.memo(
  ({ onRequestSwitch }) => {
    const activeTabRef = useRef<GalleryTab>('sloped');
    const slopedTabRef = useRef<HTMLButtonElement>(null);
    const flatTabRef = useRef<HTMLButtonElement>(null);
    const pillRef = useRef<HTMLSpanElement>(null);

    const updatePillPosition = useCallback((tab: GalleryTab, animate: boolean) => {
      const targetBtn = tab === 'sloped' ? slopedTabRef.current : flatTabRef.current;
      const pillEl = pillRef.current;
      if (!targetBtn || !pillEl) return;

      const x = targetBtn.offsetLeft;
      const width = targetBtn.offsetWidth;

      if (!animate) {
        pillEl.classList.remove('our-work-segmented-pill--animated');
        pillEl.style.width = `${width}px`;
        pillEl.style.transform = `translateX(${x}px) translateZ(0)`;
        // Force synchronous reflow so initial position commits before enabling transition
        void pillEl.offsetWidth;
        pillEl.classList.add('our-work-segmented-pill--animated');
      } else {
        pillEl.classList.add('our-work-segmented-pill--animated');
        pillEl.style.width = `${width}px`;
        pillEl.style.transform = `translateX(${x}px) translateZ(0)`;
      }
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
      (nextTab: GalleryTab, moveFocus: boolean) => {
        if (nextTab === activeTabRef.current) return;

        // Ask grid panel if switch can start (ignored if a switch is already animating)
        const didStart = onRequestSwitch(nextTab);
        if (!didStart) return;

        activeTabRef.current = nextTab;

        const slopedBtn = slopedTabRef.current;
        const flatBtn = flatTabRef.current;
        const isSloped = nextTab === 'sloped';

        if (slopedBtn) {
          slopedBtn.setAttribute('aria-selected', isSloped ? 'true' : 'false');
          slopedBtn.tabIndex = isSloped ? 0 : -1;
          slopedBtn.classList.toggle('our-work-tab-btn--active', isSloped);
          slopedBtn.classList.toggle('our-work-tab-btn--inactive', !isSloped);
        }

        if (flatBtn) {
          flatBtn.setAttribute('aria-selected', !isSloped ? 'true' : 'false');
          flatBtn.tabIndex = !isSloped ? 0 : -1;
          flatBtn.classList.toggle('our-work-tab-btn--active', !isSloped);
          flatBtn.classList.toggle('our-work-tab-btn--inactive', isSloped);
        }

        const prefersReducedMotion =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        updatePillPosition(nextTab, !prefersReducedMotion);

        if (moveFocus) {
          if (isSloped) {
            slopedBtn?.focus();
          } else {
            flatBtn?.focus();
          }
        }
      },
      [onRequestSwitch, updatePillPosition]
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next: GalleryTab = activeTabRef.current === 'sloped' ? 'flat' : 'sloped';
          triggerTabSwitch(next, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          triggerTabSwitch('sloped', true);
        } else if (e.key === 'End') {
          e.preventDefault();
          triggerTabSwitch('flat', true);
        }
      },
      [triggerTabSwitch]
    );

    return (
      <div
        role="tablist"
        aria-label="Project gallery categories"
        onKeyDown={handleKeyDown}
        className="our-work-segmented-control mx-auto"
      >
        {/* Static background layer with backdrop-filter: never animated, transitioned, or opacity-changed */}
        <span aria-hidden="true" className="our-work-segmented-bg" />

        {/* Single always-mounted sliding white pill */}
        <span
          ref={pillRef}
          aria-hidden="true"
          className="our-work-segmented-pill"
        />

        <button
          ref={slopedTabRef}
          id="tab-gallery-sloped"
          role="tab"
          type="button"
          aria-selected={true}
          aria-controls="panel-gallery-items"
          tabIndex={0}
          onClick={() => triggerTabSwitch('sloped', false)}
          className="our-work-tab-btn our-work-tab-btn--active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#99193A]"
        >
          Sloped Roofs
        </button>

        <button
          ref={flatTabRef}
          id="tab-gallery-flat"
          role="tab"
          type="button"
          aria-selected={false}
          aria-controls="panel-gallery-items"
          tabIndex={-1}
          onClick={() => triggerTabSwitch('flat', false)}
          className="our-work-tab-btn our-work-tab-btn--inactive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#99193A]"
        >
          Flat Roofs
        </button>
      </div>
    );
  },
  () => true
);

export const GALLERY_SLIDE_SIZES =
  '(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) min(calc(100vw - 48px), 64vh), min(calc(100vw - 64px), 64vh)';

export interface OurWorkSlide {
  id: number;
  label?: string;
  alt: string;
  src: string;
  webpSrcSet?: string;
  jpegSrcSet?: string;
  sizes?: string;
  width: number;
  height: number;
  objectPositionClass?: string;
}

export const SLOPED_ROOF_SLIDES: OurWorkSlide[] = [
  {
    id: 1,
    alt: 'Aerial view of a residential sloped roof with burgundy architectural shingles installed by Lamdec',
    src: '/images/work-sloped-1-1600.jpg',
    webpSrcSet: '/images/work-sloped-1-900.webp 900w, /images/work-sloped-1-1280.webp 1280w, /images/work-sloped-1-1600.webp 1600w',
    jpegSrcSet: '/images/work-sloped-1-900.jpg 900w, /images/work-sloped-1-1280.jpg 1280w, /images/work-sloped-1-1600.jpg 1600w',
    sizes: GALLERY_SLIDE_SIZES,
    width: 1600,
    height: 1216,
    objectPositionClass: 'object-center',
  },
  {
    id: 2,
    alt: 'Green architectural shingle sloped roof installation with dormer and white fascia by Lamdec',
    src: '/images/work-sloped-2-1600.jpg',
    webpSrcSet: '/images/work-sloped-2-900.webp 900w, /images/work-sloped-2-1280.webp 1280w, /images/work-sloped-2-1600.webp 1600w',
    jpegSrcSet: '/images/work-sloped-2-900.jpg 900w, /images/work-sloped-2-1280.jpg 1280w, /images/work-sloped-2-1600.jpg 1600w',
    sizes: GALLERY_SLIDE_SIZES,
    width: 1600,
    height: 2133,
    objectPositionClass: 'object-center',
  },
];

export const FLAT_ROOF_SLIDES: OurWorkSlide[] = [
  {
    id: 1,
    alt: 'Flat roof conversion with dark architectural shingles and open GI steel truss work by Lamdec',
    src: '/images/work-flat-1-960.jpg',
    webpSrcSet: '/images/work-flat-1-900.webp 900w, /images/work-flat-1-960.webp 960w',
    jpegSrcSet: '/images/work-flat-1-900.jpg 900w, /images/work-flat-1-960.jpg 960w',
    sizes: GALLERY_SLIDE_SIZES,
    width: 960,
    height: 1280,
    objectPositionClass: 'object-[center_72%]',
  },
  {
    id: 2,
    alt: 'Completed flat roof conversion with steel truss overhang, dormers, and dark brown stone-coated roofing by Lamdec',
    src: '/images/work-flat-2-1200.jpg',
    webpSrcSet: '/images/work-flat-2-900.webp 900w, /images/work-flat-2-1200.webp 1200w',
    jpegSrcSet: '/images/work-flat-2-900.jpg 900w, /images/work-flat-2-1200.jpg 1200w',
    sizes: GALLERY_SLIDE_SIZES,
    width: 1200,
    height: 1600,
    objectPositionClass: 'object-[center_42%]',
  },
];

interface OurWorkTabSlideshowProps {
  tab: GalleryTab;
  slides: OurWorkSlide[];
  staggerOffsetMs: number;
  isActiveTab: boolean;
  isDisplayed: boolean;
}

const OurWorkTabSlideshow: React.FC<OurWorkTabSlideshowProps> = React.memo(
  ({ tab, slides, staggerOffsetMs, isActiveTab, isDisplayed }) => {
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
      preloadGroup: 'our-work',
      preloadSubPriorityOffset: tab === 'sloped' ? 0 : 2,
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

    const carouselLabel =
      tab === 'sloped' ? 'Sloped roofs project slideshow' : 'Flat roofs project slideshow';

    return (
      <div
        data-active-tab={isDisplayed ? 'true' : 'false'}
        aria-hidden={!isDisplayed}
        style={{
          display: isDisplayed ? 'block' : 'none',
          opacity: isDisplayed ? 1 : 0,
          pointerEvents: isDisplayed ? 'auto' : 'none',
        }}
        className={`col-start-1 row-start-1 w-full space-y-4 ${
          isDisplayed ? 'relative z-10' : 'relative z-0'
        }`}
      >
        <div className="gallery-editorial-item gallery-photo-reveal w-full">
          <div
            ref={containerRef}
            role="region"
            aria-roledescription="carousel"
            aria-label={carouselLabel}
            tabIndex={isDisplayed ? 0 : -1}
            data-testid={`our-work-slideshow-${tab}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onPointerLeave={handlePointerLeave}
            onContextMenu={handleContextMenu}
            onKeyDown={handleKeyDown}
            className="our-work-slideshow-panel our-work-slideshow-panel--portrait photo-skeleton-host"
          >
            {/* Stacked slideshow images */}
            <div className="absolute inset-0 z-[2] w-full h-full pointer-events-none">
            {slides.map((slide, index) => {
              const isFirst = index === 0;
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
                    className={`hero-slide-img ${
                      slide.objectPositionClass ?? 'object-center'
                    } ${isFirst ? 'hero-slide--active' : ''}`}
                  />
                </picture>
              );
            })}
          </div>

          {/* Accessible live region */}
          <div ref={liveRegionRef} className="sr-only" aria-live="polite">
            {slides[0]?.label ?? slides[0]?.alt}
          </div>

          {/* Visible PLACEHOLDER label (only rendered for tabs that still use placeholders) */}
          {hasPlaceholderLabel && (
            <div
              data-slideshow-ignore-tap="true"
              className="absolute top-4 left-4 right-4 z-10 pointer-events-none flex items-start"
            >
              <span
                ref={labelRef}
                data-testid={`our-work-placeholder-label-${tab}`}
                className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#2B2724] bg-[#FFFFFF]/90 px-3 py-1 rounded-[16px] border border-[#C8BFB0]"
              >
                {slides[0].label}
              </span>
            </div>
          )}

          {/* Indicator lines centred at the bottom */}
          <div
            role="group"
            data-slideshow-ignore-tap="true"
            aria-label={`${carouselLabel} slides`}
            className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-[6px]"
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
                  tabIndex={isDisplayed ? 0 : -1}
                  onClick={(e) => selectSlide(index, e)}
                  aria-label={`Show ${slide.alt}`}
                  aria-current={isFirst ? 'true' : undefined}
                  className="py-2 px-0 bg-transparent border-0 cursor-pointer flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#99193A]"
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
        </div>
      </div>
    );
  }
);

/**
 * SECTION 4: OUR WORK (gallery)
 * - Two tabs: "Sloped Roofs" and "Flat Roofs".
 * - One 4-slot rightward image slideshow per tab powered by useRightwardSlideshow.
 * - Short caption line below with only roof type and material ("Roof type, Material"), no location.
 */
export const GallerySection: React.FC = () => {
  const [displayedTab, setDisplayedTab] = useState<GalleryTab>('sloped');
  const [activeSlideshowTab, setActiveSlideshowTab] = useState<GalleryTab>('sloped');
  const [minGridHeight, setMinGridHeight] = useState<number>(0);

  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const tabHeightsRef = useRef<{ sloped: number; flat: number }>({
    sloped: 0,
    flat: 0,
  });
  const lastViewportWidthRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerWidth : 0
  );

  const measureGridHeight = useCallback((tab: GalleryTab) => {
    const gridEl = gridRef.current;
    if (!gridEl) return;

    const prevMinHeight = gridEl.style.minHeight;
    const needsReset = Boolean(prevMinHeight && prevMinHeight !== '0px');
    if (needsReset) {
      gridEl.style.minHeight = '0px';
    }
    const naturalHeight = Math.ceil(gridEl.offsetHeight);
    if (needsReset) {
      gridEl.style.minHeight = prevMinHeight;
    }

    if (naturalHeight > 0) {
      tabHeightsRef.current[tab] = naturalHeight;
      const taller = Math.max(tabHeightsRef.current.sloped, tabHeightsRef.current.flat);
      setMinGridHeight((prev) => (prev !== taller ? taller : prev));
    }
  }, []);

  // Measure taller grid height on mount, width change, and font load so the page never jumps
  useLayoutEffect(() => {
    measureGridHeight(displayedTab);

    let rafId = 0;
    const handleResize = () => {
      const currentWidth = window.innerWidth;
      if (currentWidth === lastViewportWidthRef.current) return;
      lastViewportWidthRef.current = currentWidth;
      const otherTab: GalleryTab = displayedTab === 'sloped' ? 'flat' : 'sloped';
      tabHeightsRef.current[otherTab] = 0;
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        measureGridHeight(displayedTab);
      });
    };

    window.addEventListener('resize', handleResize, { passive: true });

    let cancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          measureGridHeight(displayedTab);
        }
      });
    }

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [displayedTab, measureGridHeight]);

  // Initial ScrollTrigger reveal for header text synced at 'top 85%' inside gsap.context() (images stay visible immediately)
  useLayoutEffect(() => {
    const sectionEl = sectionRef.current;
    const gridEl = gridRef.current;
    if (!sectionEl || !gridEl) return;

    const ctx = gsap.context(() => {
      const reduced = isReducedMotionPreferred();
      const headerItems = sectionEl.querySelectorAll<HTMLElement>('.gallery-header-reveal');

      if (headerItems.length > 0) {
        if (reduced) {
          gsap.fromTo(
            headerItems,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.25,
              ease: 'power1.out',
              scrollTrigger: {
                trigger: gridEl,
                start: 'top 85%',
                once: true,
              },
            }
          );
        } else {
          gsap.set(headerItems, { opacity: 0, y: 14, force3D: true });
          ScrollTrigger.create({
            trigger: gridEl,
            start: 'top 85%',
            once: true,
            onEnter: () => {
              gsap.to(headerItems, {
                opacity: 1,
                duration: 0.68,
                stagger: 0.05,
                ease: 'power1.out',
                overwrite: 'auto',
              });
              gsap.to(headerItems, {
                y: 0,
                duration: 0.72,
                stagger: 0.05,
                ease: 'power2.out',
                force3D: true,
                overwrite: 'auto',
                clearProps: 'transform,willChange',
              });
            },
          });
        }
      }

      ScrollTrigger.refresh();
    }, sectionEl);

    return () => {
      ctx.revert();
    };
  }, []);

  // Switch Our Work tabs instantaneously with zero image fade/scale animation
  const handleRequestSwitch = useCallback((nextTab: GalleryTab): boolean => {
    setActiveSlideshowTab(nextTab);
    setDisplayedTab(nextTab);
    return true;
  }, []);

  return (
    <section
      id="our-work"
      ref={sectionRef}
      aria-labelledby="our-work-heading"
      className="py-16 sm:py-24 bg-[#EFECE6] border-b border-[#D9D2C5] overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-[20px] sm:px-6 lg:px-8">
        {/* Static Editorial Header + Centred Never-Remounting Segmented Tab Bar */}
        <div className="flex flex-col items-center text-center gap-8 pb-10 border-b border-[#D9D2C5]">
          <div className="gallery-header-reveal w-full flex flex-col items-start text-left">
            <span className="block text-[12px] uppercase tracking-[0.16em] font-semibold text-[#99193A] tabular-nums mb-3">
              04 &middot; Our Work
            </span>
            <h2
              id="our-work-heading"
              className="font-display text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.12] font-normal text-[#2B2724] text-balance"
            >
              Selected installations across South India.
            </h2>
          </div>

          <GalleryTabBar onRequestSwitch={handleRequestSwitch} />
        </div>

        {/* Tab Panel with one 4-slot rightward image slideshow per tab */}
        <div
          id="panel-gallery-items"
          ref={gridRef}
          role="tabpanel"
          aria-labelledby={displayedTab === 'sloped' ? 'tab-gallery-sloped' : 'tab-gallery-flat'}
          style={{ minHeight: minGridHeight > 0 ? `${minGridHeight}px` : undefined }}
          className="pt-12 sm:pt-16 grid grid-cols-1"
        >
          <OurWorkTabSlideshow
            tab="sloped"
            slides={SLOPED_ROOF_SLIDES}
            staggerOffsetMs={400}
            isActiveTab={displayedTab === 'sloped' && activeSlideshowTab === 'sloped'}
            isDisplayed={displayedTab === 'sloped'}
          />
          <OurWorkTabSlideshow
            tab="flat"
            slides={FLAT_ROOF_SLIDES}
            staggerOffsetMs={1100}
            isActiveTab={displayedTab === 'flat' && activeSlideshowTab === 'flat'}
            isDisplayed={displayedTab === 'flat'}
          />
        </div>
      </div>
    </section>
  );
};

