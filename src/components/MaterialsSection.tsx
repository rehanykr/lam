import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  SHINGLES_BRANDS,
  SHINGLES_BENEFITS,
  STONE_COATED_BRANDS,
  STONE_COATED_PATTERNS,
  STONE_COATED_BENEFITS,
  STONE_COATED_NOTE,
} from '../utils/quoteLogic';
import { PhotoPlaceholder } from './PhotoPlaceholder';
import { useRightwardSlideshow } from '../utils/useRightwardSlideshow';
import { isReducedMotionPreferred } from '../utils/usePhotoEffects';

gsap.registerPlugin(ScrollTrigger);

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
          <div className="absolute inset-0 z-[2] w-full h-full pointer-events-none">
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
                className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#2B2724] bg-[#FFFFFF]/85 px-3 py-1 rounded-[16px] border border-[#FFFFFF]/60"
              >
                {slides[0].label}
              </span>
            </div>
          )}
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

    const updatePillPosition = useCallback((tab: MaterialTab, animate: boolean) => {
      const targetBtn = tab === 'shingles' ? shinglesTabRef.current : stoneTabRef.current;
      const pillEl = pillRef.current;
      if (!targetBtn || !pillEl) return;

      const x = targetBtn.offsetLeft;
      const width = targetBtn.offsetWidth;

      if (!animate) {
        pillEl.classList.remove('materials-segmented-pill--animated');
        pillEl.style.width = `${width}px`;
        pillEl.style.transform = `translateX(${x}px) translateZ(0)`;
        // Force synchronous reflow so initial position commits before enabling transition
        void pillEl.offsetWidth;
        pillEl.classList.add('materials-segmented-pill--animated');
      } else {
        pillEl.classList.add('materials-segmented-pill--animated');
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
      (nextTab: MaterialTab, moveFocus: boolean) => {
        if (nextTab === activeTabRef.current) return;

        // Ask content panel if switch can start (ignored if a switch is already animating)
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

        const prefersReducedMotion =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        updatePillPosition(nextTab, !prefersReducedMotion);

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
        {/* Static background layer with backdrop-filter: never animated, transitioned, or opacity-changed */}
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
          className="materials-tab-btn materials-tab-btn--active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#99193A]"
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
          className="materials-tab-btn materials-tab-btn--inactive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#99193A]"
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
  const [minPanelHeight, setMinPanelHeight] = useState<number>(0);

  const displayedTabRef = useRef<MaterialTab>('shingles');
  displayedTabRef.current = displayedTab;

  const sectionRef = useRef<HTMLElement>(null);
  const shinglesPanelRef = useRef<HTMLDivElement>(null);
  const shinglesInnerRef = useRef<HTMLDivElement>(null);
  const stonePanelRef = useRef<HTMLDivElement>(null);
  const stoneInnerRef = useRef<HTMLDivElement>(null);

  const tabHeightsRef = useRef<{ shingles: number; 'stone-coated': number }>({
    shingles: 0,
    'stone-coated': 0,
  });
  const lastViewportWidthRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerWidth : 0
  );
  const isAnimatingRef = useRef<boolean>(false);
  const pendingDirectionRef = useRef<1 | -1 | null>(null);
  const scrollCtxRef = useRef<gsap.Context | null>(null);

  const getPanelRefs = useCallback((tab: MaterialTab) => {
    return tab === 'shingles'
      ? { panel: shinglesPanelRef.current, inner: shinglesInnerRef.current }
      : { panel: stonePanelRef.current, inner: stoneInnerRef.current };
  }, []);

  const measurePanelHeight = useCallback(
    (tab: MaterialTab) => {
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setMinPanelHeight((prev) => (prev !== 0 ? 0 : prev));
        return;
      }

      const { panel: panelEl, inner: innerEl } = getPanelRefs(tab);
      if (!panelEl || !innerEl) return;

      const computed = window.getComputedStyle(panelEl);
      const paddingTop = parseFloat(computed.paddingTop) || 0;
      const paddingBottom = parseFloat(computed.paddingBottom) || 0;
      const naturalHeight = Math.ceil(innerEl.offsetHeight + paddingTop + paddingBottom);

      if (naturalHeight > 0) {
        tabHeightsRef.current[tab] = naturalHeight;
        const taller = Math.max(
          tabHeightsRef.current.shingles,
          tabHeightsRef.current['stone-coated']
        );
        setMinPanelHeight((prev) => (prev !== taller ? taller : prev));
      }
    },
    [getPanelRefs]
  );

  // Measure taller tab height on mount, resize, and font load so the page never jumps
  useLayoutEffect(() => {
    measurePanelHeight(displayedTab);

    let rafId = 0;
    const handleResize = () => {
      const currentWidth = window.innerWidth;
      if (currentWidth === lastViewportWidthRef.current) return;
      lastViewportWidthRef.current = currentWidth;
      const otherTab: MaterialTab =
        displayedTab === 'shingles' ? 'stone-coated' : 'shingles';
      tabHeightsRef.current[otherTab] = 0;
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        measurePanelHeight(displayedTab);
      });
    };

    window.addEventListener('resize', handleResize, { passive: true });

    let cancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          measurePanelHeight(displayedTab);
        }
      });
    }

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [displayedTab, measurePanelHeight]);

  // Handle tab switch request from MaterialsTabBar
  const handleRequestSwitch = useCallback((nextTab: MaterialTab): boolean => {
    // Ignore clicks while a switch is currently animating
    if (isAnimatingRef.current) {
      return false;
    }

    const currentTab = displayedTabRef.current;
    const panelEl =
      currentTab === 'shingles' ? shinglesPanelRef.current : stonePanelRef.current;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !panelEl) {
      if (panelEl) {
        gsap.killTweensOf(panelEl);
        const items = panelEl.querySelectorAll<HTMLElement>('.material-stagger-item');
        gsap.killTweensOf(items);
        gsap.set(panelEl, { clearProps: 'transform,opacity' });
      }
      pendingDirectionRef.current = null;
      isAnimatingRef.current = false;
      setDisplayedTab(nextTab);
      return true;
    }

    isAnimatingRef.current = true;
    const direction: 1 | -1 = nextTab === 'stone-coated' ? 1 : -1;
    pendingDirectionRef.current = direction;

    const currentItems = panelEl.querySelectorAll<HTMLElement>('.material-stagger-item');
    gsap.killTweensOf(panelEl);
    gsap.killTweensOf(currentItems);

    // Fade out old content (0.14s) using opacity and transform only; switch active state after fade-out ends
    gsap.to(panelEl, {
      opacity: 0,
      x: -direction * 12,
      duration: 0.14,
      ease: 'power2.out',
      onComplete: () => {
        setDisplayedTab(nextTab);
      },
    });

    return true;
  }, []);

  // Initial scroll reveal for text blocks synced at ScrollTrigger start 'top 85%' inside gsap.context() (images stay visible immediately)
  useLayoutEffect(() => {
    const sectionEl = sectionRef.current;
    const shinglesPanelEl = shinglesPanelRef.current;
    if (!sectionEl || !shinglesPanelEl) return;

    const ctx = gsap.context(() => {
      const reduced = isReducedMotionPreferred();
      const brandArticles = shinglesPanelEl.querySelectorAll<HTMLElement>('.material-brand-article');

      brandArticles.forEach((article) => {
        const textCol = article.querySelector<HTMLElement>('.material-brand-text');

        if (textCol) {
          if (reduced) {
            gsap.fromTo(
              textCol,
              { opacity: 0 },
              {
                opacity: 1,
                duration: 0.25,
                ease: 'power1.out',
                scrollTrigger: {
                  trigger: article,
                  start: 'top 85%',
                  once: true,
                },
              }
            );
          } else {
            gsap.set(textCol, { opacity: 0, y: 14, force3D: true });
            ScrollTrigger.create({
              trigger: article,
              start: 'top 85%',
              once: true,
              onEnter: () => {
                gsap.to(textCol, {
                  opacity: 1,
                  duration: 0.68,
                  ease: 'power1.out',
                  overwrite: 'auto',
                });
                gsap.to(textCol, {
                  y: 0,
                  duration: 0.72,
                  ease: 'power2.out',
                  force3D: true,
                  overwrite: 'auto',
                  clearProps: 'transform,willChange',
                });
              },
            });
          }
        }
      });

      const overlays = shinglesPanelEl.querySelectorAll<HTMLElement>('.material-highlight-overlay');
      if (overlays.length > 0) {
        if (reduced) {
          gsap.set(overlays, { opacity: 1, clearProps: 'transform' });
        } else {
          overlays.forEach((overlay) => {
            gsap.set(overlay, { opacity: 0, y: 14, force3D: true });
            ScrollTrigger.create({
              trigger: overlay,
              start: 'top 85%',
              once: true,
              onEnter: () => {
                gsap.to(overlay, {
                  opacity: 1,
                  duration: 0.68,
                  ease: 'power1.out',
                  overwrite: 'auto',
                });
                gsap.to(overlay, {
                  y: 0,
                  duration: 0.72,
                  ease: 'power2.out',
                  force3D: true,
                  overwrite: 'auto',
                  clearProps: 'transform,willChange',
                });
              },
            });
          });
        }
      }

      ScrollTrigger.refresh();
    }, sectionEl);

    scrollCtxRef.current = ctx;

    return () => {
      scrollCtxRef.current = null;
      ctx.revert();
    };
  }, []);

  // Tab switch reveals: animate text blocks while images show instantaneously at opacity: 1
  useLayoutEffect(() => {
    const { panel: activePanelEl } = getPanelRefs(displayedTab);
    const inactiveTab: MaterialTab =
      displayedTab === 'shingles' ? 'stone-coated' : 'shingles';
    const { panel: inactivePanelEl } = getPanelRefs(inactiveTab);
    if (!activePanelEl) return;

    const reduced = isReducedMotionPreferred();
    const direction = pendingDirectionRef.current;
    pendingDirectionRef.current = null;

    if (direction === null) {
      return;
    }

    // Retire initial text ScrollTriggers once user starts switching tabs (kill without reverting revealed styles)
    scrollCtxRef.current?.kill();
    scrollCtxRef.current = null;

    const ctx = gsap.context(() => {
      if (inactivePanelEl) {
        const inactiveTargets = inactivePanelEl.querySelectorAll<HTMLElement>('.material-stagger-item');
        gsap.killTweensOf(inactivePanelEl);
        gsap.killTweensOf(inactiveTargets);
        gsap.set(inactivePanelEl, { opacity: 0, x: 0 });
        if (inactiveTargets.length > 0) {
          gsap.set(inactiveTargets, { clearProps: 'transform,opacity,willChange' });
        }
      }

      const staggerItems = activePanelEl.querySelectorAll<HTMLElement>('.material-stagger-item');

      gsap.killTweensOf(activePanelEl);
      gsap.killTweensOf(staggerItems);

      if (!reduced) {
        gsap.fromTo(
          activePanelEl,
          { opacity: 1, x: direction * 16, force3D: true },
          {
            opacity: 1,
            x: 0,
            duration: 0.28,
            ease: 'power2.out',
            force3D: true,
            clearProps: 'transform',
            onComplete: () => {
              isAnimatingRef.current = false;
            },
          }
        );

        if (staggerItems.length > 0) {
          gsap.fromTo(
            staggerItems,
            { opacity: 0, y: 10, force3D: true },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              stagger: 0.05,
              ease: 'power2.out',
              force3D: true,
              clearProps: 'transform,willChange',
            }
          );
        }
      } else {
        gsap.set(activePanelEl, { clearProps: 'transform,opacity' });
        if (staggerItems.length > 0) {
          gsap.set(staggerItems, { clearProps: 'transform,opacity,willChange' });
        }
        isAnimatingRef.current = false;
      }

      ScrollTrigger.refresh();
    }, activePanelEl);

    return () => {
      ctx.revert();
    };
  }, [displayedTab, getPanelRefs]);

  const isShinglesActive = displayedTab === 'shingles';
  const isStoneActive = displayedTab === 'stone-coated';

  return (
    <section
      id="materials"
      ref={sectionRef}
      aria-labelledby="materials-heading"
      className="pt-16 pb-12 md:py-24 bg-[#EFECE6] border-b border-[#D9D2C5] overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-[20px] sm:px-6 lg:px-8">
        {/* Static Editorial Header + Never-Remounting Segmented Tab Bar */}
        <div className="flex flex-col items-center text-center gap-8 pb-10 border-b border-[#D9D2C5]">
          <div className="w-full flex flex-col items-start text-left">
            <span className="block text-[12px] uppercase tracking-[0.16em] font-semibold text-[#99193A] tabular-nums mb-3">
              02 &middot; Materials
            </span>
            <h2
              id="materials-heading"
              className="font-display text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.12] font-normal text-[#2B2724] text-balance"
            >
              Roofing materials selected for South Indian weather.
            </h2>
          </div>

          <MaterialsTabBar onRequestSwitch={handleRequestSwitch} />
        </div>

        {/* Content Panels below the tab bar (both kept mounted; inactive hidden with visibility/opacity) */}
        <div className="relative">
          <div
            id="panel-shingles"
            ref={shinglesPanelRef}
            role="tabpanel"
            aria-labelledby="tab-shingles"
            aria-hidden={!isShinglesActive}
            style={{
              minHeight: minPanelHeight > 0 ? `${minPanelHeight}px` : undefined,
              display: isShinglesActive ? 'block' : 'none',
            }}
            className="relative z-10 pt-12 md:pt-16"
          >
            <div ref={shinglesInnerRef} className="space-y-10 md:space-y-20">
              {/* Available Brands header (matching Stone-coated tab style) */}
              <div className="material-stagger-item grid grid-cols-1 lg:grid-cols-12 gap-8 items-baseline pb-12 border-b border-[#D9D2C5]">
                <div className="lg:col-span-4">
                  <span className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[#57504B]">
                    Available Brands
                  </span>
                </div>
                <div className="lg:col-span-8 flex flex-wrap items-baseline gap-x-12 gap-y-4">
                  {SHINGLES_BRANDS.map((brand) => (
                    <span
                      key={brand.id}
                      className="font-display text-[28px] sm:text-[34px] leading-[1.15] text-[#2B2724]"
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
                        index > 0 ? 'pt-10 md:pt-20 border-t border-[#D9D2C5]' : ''
                      }`}
                    >
                    <div
                      className={`material-brand-text material-stagger-item lg:col-span-4 space-y-3 ${
                        isPhotoLeftDesktop ? 'lg:order-2' : 'lg:order-1'
                      }`}
                    >
                      <span className="text-[12px] uppercase tracking-[0.14em] text-[#57504B] tabular-nums block">
                        0{index + 1}
                      </span>
                      <h3 className="font-display text-[30px] sm:text-[36px] leading-[1.15] font-normal text-[#2B2724]">
                        {brand.name}
                        {brand.origin ? (
                          <>
                            {' '}
                            <span className="block text-[16px] font-body font-normal text-[#57504B] mt-1">
                              ({brand.origin})
                            </span>
                          </>
                        ) : null}
                      </h3>
                    </div>

                    <div
                      className={`lg:col-span-8 ${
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
                          <div className="material-highlight-overlay bg-[#FFFFFF]/90 backdrop-blur-[8px] border border-[#FFFFFF]/60 shadow-[0_8px_32px_rgba(43,39,36,0.10)] rounded-[16px] p-5 sm:p-6 max-w-xl">
                            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#57504B] mb-2">
                              Key Highlights
                            </p>
                            <ul className="space-y-2">
                              {brand.highlights.map((hl, i) => (
                                <li
                                  key={i}
                                  className="text-[15px] sm:text-[16px] leading-[1.55] font-medium text-[#99193A]"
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
              <div className="material-stagger-item pt-10 md:pt-12 border-t border-[#D9D2C5] grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
                <div className="lg:col-span-4">
                  <h3 className="font-display text-[24px] sm:text-[28px] font-normal text-[#2B2724]">
                    Headline Benefits
                  </h3>
                </div>
                <div className="lg:col-span-8">
                  <ol className="divide-y divide-[#D9D2C5] border-t border-b border-[#D9D2C5]">
                    {SHINGLES_BENEFITS.map((benefit, idx) => (
                      <li
                        key={benefit}
                        className="material-stagger-item py-5 flex items-baseline gap-6 text-[17px] sm:text-[19px] text-[#2B2724]"
                      >
                        <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#57504B] tabular-nums shrink-0">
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
            ref={stonePanelRef}
            role="tabpanel"
            aria-labelledby="tab-stone-coated"
            aria-hidden={!isStoneActive}
            style={{
              minHeight: minPanelHeight > 0 ? `${minPanelHeight}px` : undefined,
              display: isStoneActive ? 'block' : 'none',
            }}
            className="relative z-10 pt-12 md:pt-16"
          >
            <div ref={stoneInnerRef} className="space-y-10 md:space-y-20">
              {/* Brands header (text names only, no origin claim, no brand logos) */}
              <div className="material-stagger-item grid grid-cols-1 lg:grid-cols-12 gap-8 items-baseline pb-12 border-b border-[#D9D2C5]">
                <div className="lg:col-span-4">
                  <span className="text-[12px] uppercase tracking-[0.14em] font-semibold text-[#57504B]">
                    Available Brands
                  </span>
                </div>
                <div className="lg:col-span-8 flex flex-wrap items-baseline gap-x-12 gap-y-4">
                  {STONE_COATED_BRANDS.map((brandName) => (
                    <span
                      key={brandName}
                      className="font-display text-[28px] sm:text-[34px] leading-[1.15] text-[#2B2724]"
                    >
                      {brandName}
                    </span>
                  ))}
                </div>
              </div>

              {/* Two patterns with photo placeholders: Shake and Shingles */}
              <div>
                <span className="material-stagger-item block text-[12px] uppercase tracking-[0.14em] font-semibold text-[#57504B] mb-8">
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
                        <h3 className="material-stagger-item font-display text-[24px] sm:text-[28px] font-normal text-[#2B2724]">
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
              <div className="material-stagger-item pt-10 md:pt-12 border-t border-[#D9D2C5] grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
                <div className="lg:col-span-4">
                  <h3 className="font-display text-[24px] sm:text-[28px] font-normal text-[#2B2724]">
                    Headline Benefits
                  </h3>
                </div>
                <div className="lg:col-span-8">
                  <ol className="divide-y divide-[#D9D2C5] border-t border-b border-[#D9D2C5]">
                    {STONE_COATED_BENEFITS.map((benefit, idx) => (
                      <li
                        key={benefit}
                        className="material-stagger-item py-5 flex items-baseline gap-6 text-[17px] sm:text-[19px] text-[#2B2724]"
                      >
                        <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#57504B] tabular-nums shrink-0">
                          0{idx + 1}
                        </span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-5 text-[14px] text-[#57504B]">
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
