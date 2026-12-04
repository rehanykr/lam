import React, { useLayoutEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRightwardSlideshow } from '../utils/useRightwardSlideshow';
import {
  isReducedMotionPreferred,
  whenFrameMediaLoaded,
  setPhotoRevealInitialState,
  completeSkeletonHandoff,
} from '../utils/usePhotoEffects';

gsap.registerPlugin(ScrollTrigger);

export interface HeroCaptionConfig {
  location: string;
  roofAndMaterial: string;
}

export const HERO_CAPTION_ITEMS: readonly [
  HeroCaptionConfig,
  HeroCaptionConfig,
  HeroCaptionConfig,
  HeroCaptionConfig,
] = [
  { location: 'Tirur, Malappuram', roofAndMaterial: 'Sloped roof, Shingles' },
  { location: 'Mayanad, Calicut', roofAndMaterial: 'Sloped roof, Stone-coated' },
  { location: 'Panangangara, Malappuram', roofAndMaterial: 'Flat roof, Stone-coated' },
  { location: 'Aluva, Ernakulam', roofAndMaterial: 'Sloped roof, Shingles' },
];

export const HERO_CAPTIONS: readonly [string, string, string, string] = [
  `${HERO_CAPTION_ITEMS[0].location} \u00B7 ${HERO_CAPTION_ITEMS[0].roofAndMaterial}`,
  `${HERO_CAPTION_ITEMS[1].location} \u00B7 ${HERO_CAPTION_ITEMS[1].roofAndMaterial}`,
  `${HERO_CAPTION_ITEMS[2].location} \u00B7 ${HERO_CAPTION_ITEMS[2].roofAndMaterial}`,
  `${HERO_CAPTION_ITEMS[3].location} \u00B7 ${HERO_CAPTION_ITEMS[3].roofAndMaterial}`,
];

export interface HeroSlideData {
  id: number;
  location: string;
  label: string;
  alt: string;
  caption: string;
  src: string;
  webpSrcSet?: string;
  jpegSrcSet?: string;
  sizes?: string;
  width: number;
  height: number;
}

export const HERO_SLIDE_SIZES =
  '(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) calc(100vw - 48px), (max-width: 1440px) calc(100vw - 64px), 1376px';

export const HERO_SLIDES: HeroSlideData[] = [
  {
    id: 1,
    location: HERO_CAPTION_ITEMS[0].location,
    label: `Slide 1 of 4: ${HERO_CAPTIONS[0]}`,
    alt: 'Lamdec sloped roofing project in Tirur, Malappuram with shingles',
    caption: HERO_CAPTIONS[0],
    src: '/images/hero-1.jpg',
    webpSrcSet: '/images/hero-1-900.webp 900w, /images/hero-1-1280.webp 1280w, /images/hero-1-1600.webp 1600w',
    jpegSrcSet: '/images/hero-1-900.jpg 900w, /images/hero-1-1280.jpg 1280w, /images/hero-1-1600.jpg 1600w',
    sizes: HERO_SLIDE_SIZES,
    width: 1600,
    height: 1200,
  },
  {
    id: 2,
    location: HERO_CAPTION_ITEMS[1].location,
    label: `Slide 2 of 4: ${HERO_CAPTIONS[1]}`,
    alt: 'Lamdec sloped roofing project in Mayanad, Calicut with stone-coated roofing',
    caption: HERO_CAPTIONS[1],
    src: '/images/hero-2-opt-1280.jpg',
    webpSrcSet: '/images/hero-2-opt-900.webp 900w, /images/hero-2-opt-1280.webp 1280w',
    jpegSrcSet: '/images/hero-2-opt-900.jpg 900w, /images/hero-2-opt-1280.jpg 1280w',
    sizes: HERO_SLIDE_SIZES,
    width: 1280,
    height: 906,
  },
  {
    id: 3,
    location: HERO_CAPTION_ITEMS[2].location,
    label: `Slide 3 of 4: ${HERO_CAPTIONS[2]}`,
    alt: 'Lamdec flat roofing project in Panangangara, Malappuram with stone-coated roofing',
    caption: HERO_CAPTIONS[2],
    src: '/images/hero-3.jpg',
    webpSrcSet: '/images/hero-3-900.webp 900w, /images/hero-3-1280.webp 1280w, /images/hero-3-1600.webp 1600w',
    jpegSrcSet: '/images/hero-3-900.jpg 900w, /images/hero-3-1280.jpg 1280w, /images/hero-3-1600.jpg 1600w',
    sizes: HERO_SLIDE_SIZES,
    width: 1600,
    height: 1200,
  },
  {
    id: 4,
    location: HERO_CAPTION_ITEMS[3].location,
    label: `Slide 4 of 4: ${HERO_CAPTIONS[3]}`,
    alt: 'Lamdec sloped roofing project in Aluva, Ernakulam with shingles',
    caption: HERO_CAPTIONS[3],
    src: '/images/hero-4.jpg',
    webpSrcSet: '/images/hero-4-900.webp 900w, /images/hero-4-1280.webp 1280w, /images/hero-4-1600.webp 1600w',
    jpegSrcSet: '/images/hero-4-900.jpg 900w, /images/hero-4-1280.jpg 1280w, /images/hero-4-1600.jpg 1600w',
    sizes: HERO_SLIDE_SIZES,
    width: 1600,
    height: 1494,
  },
];

interface HeroProps {
  onOpenQuote: (e?: React.MouseEvent<HTMLElement>) => void;
  onOpenContactSheet: () => void;
}

const HeroComponent: React.FC<HeroProps> = ({ onOpenQuote, onOpenContactSheet }) => {
  const heroSectionRef = useRef<HTMLElement>(null);
  const introParagraphRef = useRef<HTMLParagraphElement>(null);
  const liveRegionRef = useRef<HTMLDivElement>(null);

  const handleSlideActivated = useCallback((index: number) => {
    if (liveRegionRef.current) {
      liveRegionRef.current.textContent = HERO_SLIDES[index].label;
    }
  }, []);

  const {
    containerRef: panelRef,
    imgRefs,
    captionRefs,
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
    slides: HERO_SLIDES,
    preloadGroup: 'hero',
    slideCount: HERO_SLIDES.length,
    staggerOffsetMs: 0,
    activeSlideClass: 'hero-slide--active',
    underSlideClass: 'hero-slide--under',
    activeIndicatorClass: 'hero-indicator-line--active',
    activeCaptionClass: 'hero-caption--active',
    eagerFirstSlide: true,
    onSlideActivated: handleSlideActivated,
  });

  // Animate above-the-fold Hero text immediately on mount; reveal slideshow panel as soon as slide 0 is loaded
  useLayoutEffect(() => {
    const heroEl = heroSectionRef.current;
    const panelEl = panelRef.current;
    if (!heroEl || !panelEl) return;

    let unsubLoad: (() => void) | null = null;
    let runPanelEntrance: (() => void) | null = null;

    const ctx = gsap.context(() => {
      const textItems = heroEl.querySelectorAll<HTMLElement>('.hero-reveal-item');
      const reduced = isReducedMotionPreferred();

      if (reduced) {
        gsap.fromTo(
          textItems,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.25,
            stagger: 0.03,
            ease: 'power1.out',
            overwrite: 'auto',
            clearProps: 'transform,willChange',
          }
        );
      } else {
        gsap.set(textItems, { opacity: 0, y: 14, force3D: true, willChange: 'transform, opacity' });
        const textTl = gsap.timeline();
        textTl.to(
          textItems,
          {
            opacity: 1,
            duration: 0.65,
            stagger: 0.05,
            ease: 'power1.out',
            overwrite: 'auto',
          },
          0
        );
        textTl.to(
          textItems,
          {
            y: 0,
            duration: 0.65,
            stagger: 0.05,
            ease: 'power2.out',
            force3D: true,
            overwrite: 'auto',
            onComplete: () => {
              gsap.set(textItems, { clearProps: 'willChange,transform' });
            },
          },
          0
        );
      }

      setPhotoRevealInitialState(panelEl);

      runPanelEntrance = () => {
        if (reduced) {
          gsap.set(panelEl, { willChange: 'opacity' });
          gsap.to(panelEl, {
            opacity: 1,
            duration: 0.25,
            ease: 'power1.out',
            overwrite: 'auto',
            onStart: () => completeSkeletonHandoff(panelEl),
            onComplete: () => {
              gsap.set(panelEl, { clearProps: 'willChange' });
            },
          });
          return;
        }

        gsap.set(panelEl, { willChange: 'transform, opacity' });
        const panelTl = gsap.timeline();
        panelTl.to(
          panelEl,
          {
            opacity: 1,
            duration: 0.65,
            ease: 'power1.out',
            overwrite: 'auto',
            onStart: () => completeSkeletonHandoff(panelEl),
          },
          0
        );
        panelTl.to(
          panelEl,
          {
            y: 0,
            scale: 1,
            duration: 0.65,
            ease: 'power2.out',
            force3D: true,
            overwrite: 'auto',
            onComplete: () => {
              gsap.set(panelEl, { clearProps: 'willChange,transform' });
            },
          },
          0
        );
      };
    }, heroEl);

    if (runPanelEntrance) {
      const triggerEntrance = runPanelEntrance;
      unsubLoad = whenFrameMediaLoaded(panelEl, () => {
        ctx.add(triggerEntrance);
      });
    }

    return () => {
      unsubLoad?.();
      ctx.revert();
    };
  }, [panelRef]);

  // Anchor the single hero gradient top edge to the 2nd line ("installed by...") or paragraph midpoint on wider screens
  useLayoutEffect(() => {
    const heroEl = heroSectionRef.current;
    const pEl = introParagraphRef.current;
    if (!heroEl || !pEl) return;

    const getLayoutTopWithin = (el: HTMLElement, ancestor: HTMLElement): number => {
      let top = 0;
      let curr: HTMLElement | null = el;
      while (curr && curr !== ancestor) {
        top += curr.offsetTop;
        curr = curr.offsetParent as HTMLElement | null;
      }
      return top;
    };

    let lastFadeStart = '';
    let fadeRafId = 0;

    const updateFadeStart = () => {
      const pTopInHero = getLayoutTopWithin(pEl, heroEl);
      const pHeight = pEl.offsetHeight;
      let targetRel = pHeight * 0.5;

      const textNode = pEl.firstChild;
      if (textNode && textNode.nodeType === Node.TEXT_NODE) {
        const fullText = textNode.textContent ?? '';
        const targetIndex = fullText.indexOf('installed');
        if (targetIndex !== -1) {
          const range = document.createRange();
          range.setStart(textNode, targetIndex);
          range.setEnd(textNode, targetIndex + 'installed'.length);
          const wordRect = range.getBoundingClientRect();
          const pRect = pEl.getBoundingClientRect();
          const wordTopRel = wordRect.top - pRect.top;
          // If "installed" wraps onto line 2+ (not on line 1), use its line top; on wider screens use paragraph midpoint
          if (wordTopRel >= wordRect.height * 0.7) {
            targetRel = wordTopRel;
          }
        }
      }

      // Start the 0% stop just above the target line so a faint, readable rose tint appears right on that line
      const fadeStartPx = Math.max(0, pTopInHero + targetRel - 9);
      const nextValue = `${fadeStartPx.toFixed(1)}px`;
      if (nextValue !== lastFadeStart) {
        lastFadeStart = nextValue;
        heroEl.style.setProperty('--hero-fade-start', nextValue);
      }
    };

    const scheduleFadeUpdate = () => {
      if (fadeRafId) return;
      fadeRafId = window.requestAnimationFrame(() => {
        fadeRafId = 0;
        updateFadeStart();
      });
    };

    updateFadeStart();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleFadeUpdate);
      ro.observe(heroEl);
      ro.observe(pEl);
    }
    window.addEventListener('resize', scheduleFadeUpdate, { passive: true });
    document.fonts?.ready?.then(scheduleFadeUpdate).catch(() => {});

    return () => {
      if (fadeRafId) window.cancelAnimationFrame(fadeRafId);
      ro?.disconnect();
      window.removeEventListener('resize', scheduleFadeUpdate);
    };
  }, []);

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
    <section
      id="top"
      ref={heroSectionRef}
      aria-label="Introduction"
      className="hero-maroon-fade relative flex flex-col justify-between pt-[100px] sm:pt-[116px] lg:pt-[124px] pb-[80px] overflow-x-clip"
    >
      {/* Top left-aligned headline, paragraph, and actions */}
      <div className="max-w-[1200px] w-full mx-auto px-[20px] sm:px-6 lg:px-8">
        <p className="hero-reveal-item text-[12px] uppercase tracking-[0.16em] font-semibold text-[#99193A] mb-4">
          Lamdec Roofing &middot; Kerala, India
        </p>

        <div className="max-w-[820px] space-y-4">
          <h1 className="hero-reveal-item font-display text-[clamp(2.15rem,4.6vw,4rem)] leading-[1.06] tracking-[-0.02em] font-normal text-[#2B2724] text-balance">
            The Complete Roofing Solution
          </h1>

          <p
            ref={introParagraphRef}
            className="hero-reveal-item text-[16px] sm:text-[18px] leading-[1.6] text-[#2B2724] max-w-[54ch]"
          >
            Shingle and stone-coated roofing, supplied and installed by our own skilled team across South India.
          </p>

          <div className="hero-reveal-item flex flex-wrap items-center gap-4 sm:gap-5 pt-2">
            <button
              type="button"
              onClick={(e) => onOpenQuote(e)}
              className="quote-cta-btn h-[40px] px-5 bg-[#99193A] hover:bg-[#7D142F] text-[#FFFFFF] font-body text-[15px] font-medium leading-none inline-flex items-center justify-center text-center rounded-full shadow-[0_8px_32px_rgba(43,39,36,0.10)] cursor-pointer whitespace-nowrap"
            >
              Get a Quote
            </button>

            <button
              type="button"
              onClick={onOpenContactSheet}
              className="quote-cta-btn h-[40px] px-5 bg-[#FFFFFF] hover:bg-[#EFECE6] text-[#99193A] font-body text-[15px] font-medium leading-none inline-flex items-center justify-center text-center rounded-full border border-[#D9D2C5]/80 shadow-[0_8px_32px_rgba(43,39,36,0.10)] cursor-pointer whitespace-nowrap"
            >
              Call or WhatsApp
            </button>
          </div>
        </div>
      </div>

      {/* Centred 1440px max-width container for the full-width hero slideshow panel */}
      <div className="max-w-[1440px] w-full mx-auto px-[20px] sm:px-6 lg:px-8 mt-6 sm:mt-8">
        <div
          ref={panelRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Recent projects slideshow"
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerLeave}
          onContextMenu={handleContextMenu}
          onKeyDown={handleKeyDown}
          data-photo-in-view="true"
          className="hero-slideshow-panel photo-skeleton-host"
        >
          {/* All 4 images mounted at all times, stacked in the same box */}
          <div className="absolute inset-0 z-[2] w-full h-full pointer-events-none">
            {HERO_SLIDES.map((slide, index) => {
              const isInitialActive = index === 0;
              return (
                <picture key={slide.id} className="contents">
                  {slide.webpSrcSet && (
                    <source
                      type="image/webp"
                      srcSet={isInitialActive ? slide.webpSrcSet : undefined}
                      sizes={slide.sizes}
                    />
                  )}
                  {slide.jpegSrcSet && (
                    <source
                      type="image/jpeg"
                      srcSet={isInitialActive ? slide.jpegSrcSet : undefined}
                      sizes={slide.sizes}
                    />
                  )}
                  <img
                    ref={(el) => {
                      imgRefs.current[index] = el;
                    }}
                    src={isInitialActive ? slide.src : undefined}
                    srcSet={isInitialActive ? slide.jpegSrcSet : undefined}
                    sizes={slide.sizes}
                    alt={slide.alt}
                    width={slide.width}
                    height={slide.height}
                    loading="eager"
                    decoding="async"
                    fetchPriority={isInitialActive ? 'high' : undefined}
                    draggable={false}
                    onLoad={(e) => {
                      markSlideLoadedAndDecoded(index, e.currentTarget);
                    }}
                    onError={(e) => {
                      handleSlideImageError(index, e.currentTarget);
                    }}
                    className={`hero-slide-img${
                      isInitialActive ? ' hero-slide--active' : ''
                    }`}
                  />
                </picture>
              );
            })}
          </div>

          {/* Rich dark bottom gradient scrim for legible white caption & indicator dots */}
          <div aria-hidden="true" className="hero-bottom-scrim" />

          {/* Accessible live region synced via ref */}
          <div ref={liveRegionRef} className="sr-only" aria-live="polite">
            {HERO_SLIDES[0].label}
          </div>

          {/* Top-left static pill label: "Recent Projects" */}
          <div
            data-slideshow-ignore-tap="true"
            className="absolute top-2.5 left-3 sm:top-5 sm:left-6 z-10 pointer-events-none"
          >
            <span className="hero-recent-projects-pill">
              Recent Projects
            </span>
          </div>

          {/* Bottom bar: caption on left, dots on right so neither overlaps watermarks or the other */}
          <div className="absolute bottom-[42px] left-3 right-3 sm:bottom-[60px] sm:left-6 sm:right-6 z-10 flex items-end justify-between gap-2 sm:gap-6 pointer-events-none">
            <div className="grid flex-1 min-w-0">
              {HERO_CAPTIONS.map((captionText, index) => {
                const isInitialActive = index === 0;
                return (
                  <p
                    key={HERO_SLIDES[index].id}
                    ref={(el) => {
                      captionRefs.current[index] = el;
                    }}
                    aria-hidden={!isInitialActive}
                    className={`hero-slide-caption col-start-1 row-start-1 self-end m-0 font-body text-[10.5px] sm:text-[14px] font-medium tracking-[-0.01em] sm:tracking-normal leading-[1.25] sm:leading-[1.35] text-[#FFFFFF] line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]${
                      isInitialActive ? ' hero-caption--active' : ''
                    }`}
                  >
                    {captionText}
                  </p>
                );
              })}
            </div>

            <div
              role="group"
              data-slideshow-ignore-tap="true"
              aria-label="Recent project slides"
              className="pointer-events-auto shrink-0 flex items-center gap-[5px] sm:gap-[8px] pb-[1px]"
            >
              {HERO_SLIDES.map((slide, index) => {
                const isInitialActive = index === 0;
                return (
                  <button
                    key={slide.id}
                    ref={(el) => {
                      indicatorBtnRefs.current[index] = el;
                    }}
                    type="button"
                    onClick={(e) => selectSlide(index, e)}
                    aria-label={`Show slide ${index + 1}: ${slide.caption}`}
                    aria-current={isInitialActive ? 'true' : undefined}
                    className="relative py-1.5 px-0 bg-transparent border-0 cursor-pointer flex items-center justify-center before:content-[''] before:absolute before:-inset-y-2 before:-inset-x-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                  >
                    <span
                      ref={(el) => {
                        indicatorLineRefs.current[index] = el;
                      }}
                      className={`hero-indicator-line${
                        isInitialActive ? ' hero-indicator-line--active' : ''
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const Hero = React.memo(HeroComponent);
