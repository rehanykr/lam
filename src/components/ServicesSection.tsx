import React, { useLayoutEffect, useRef, useCallback } from 'react';
import { Home, Layers, Droplets, ThermometerSun, type LucideIcon } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRightwardSlideshow } from '../utils/useRightwardSlideshow';
import { isReducedMotionPreferred } from '../utils/usePhotoEffects';

gsap.registerPlugin(ScrollTrigger);

export const SERVICE_SLIDE_SIZES =
  '(min-width: 1200px) 544px, (min-width: 1024px) calc(50vw - 56px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 40px)';

export interface ServiceSlideImage {
  id: number;
  label?: string;
  caption?: string;
  alt: string;
  src: string;
  webpSrcSet?: string;
  jpegSrcSet?: string;
  sizes?: string;
  width: number;
  height: number;
  objectPositionClass?: string;
  containPadded?: boolean;
}

export interface ServiceItemData {
  number: string;
  title: string;
  subLabel: 'Supply and Installation' | 'Installation';
  copy: string;
  photoDesktopSide: 'left' | 'right';
  staggerOffsetMs: number;
  slides: ServiceSlideImage[];
  slotClassName?: string;
}

export const SHINGLE_SERVICE_SLIDES: ServiceSlideImage[] = [
  {
    id: 1,
    alt: 'Lamdec shingle roofing project 1',
    src: '/images/shingles-1.jpg',
    webpSrcSet: '/images/shingles-1-900.webp 900w, /images/shingles-1-1280.webp 1280w, /images/shingles-1-1600.webp 1600w',
    jpegSrcSet: '/images/shingles-1-900.jpg 900w, /images/shingles-1-1280.jpg 1280w, /images/shingles-1-1600.jpg 1600w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 1600,
    height: 1341,
  },
  {
    id: 2,
    alt: 'Aerial view of a burgundy architectural shingle roof installation by Lamdec',
    src: '/images/shingles-2-1280.jpg',
    webpSrcSet: '/images/shingles-2-900.webp 900w, /images/shingles-2-1280.webp 1280w',
    jpegSrcSet: '/images/shingles-2-900.jpg 900w, /images/shingles-2-1280.jpg 1280w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 1280,
    height: 864,
    objectPositionClass: 'object-center',
  },
  {
    id: 3,
    alt: 'Lamdec shingle roofing project 3',
    src: '/images/shingles-3.jpg',
    webpSrcSet: '/images/shingles-3-900.webp 900w, /images/shingles-3-1280.webp 1280w, /images/shingles-3-1600.webp 1600w',
    jpegSrcSet: '/images/shingles-3-900.jpg 900w, /images/shingles-3-1280.jpg 1280w, /images/shingles-3-1600.jpg 1600w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 1600,
    height: 2783,
    objectPositionClass: 'object-[center_24%]',
  },
  {
    id: 4,
    alt: 'Lamdec shingle roofing project 4',
    src: '/images/shingles-4.jpg',
    webpSrcSet: '/images/shingles-4-900.webp 900w, /images/shingles-4-1280.webp 1280w, /images/shingles-4-1600.webp 1600w',
    jpegSrcSet: '/images/shingles-4-900.jpg 900w, /images/shingles-4-1280.jpg 1280w, /images/shingles-4-1600.jpg 1600w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 1600,
    height: 902,
  },
];

export const STONE_COATED_SERVICE_SLIDES: ServiceSlideImage[] = [
  {
    id: 1,
    alt: 'Three charcoal-black stone-coated pyramid roofs on a white curved-balcony home by Lamdec',
    src: '/images/stone-coated-4.jpg',
    webpSrcSet: '/images/stone-coated-4-900.webp 900w, /images/stone-coated-4-1600.webp 1280w',
    jpegSrcSet: '/images/stone-coated-4-900.jpg 900w, /images/stone-coated-4-1600.jpg 1280w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 1280,
    height: 960,
    objectPositionClass: 'object-center',
  },
  {
    id: 2,
    alt: 'Multi-tier crimson red stone-coated hip roofs with white eaves installed by Lamdec',
    src: '/images/stone-coated-2.jpg',
    webpSrcSet: '/images/stone-coated-2-900.webp 900w, /images/stone-coated-2-1600.webp 909w',
    jpegSrcSet: '/images/stone-coated-2-900.jpg 900w, /images/stone-coated-2-1600.jpg 909w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 909,
    height: 1600,
    objectPositionClass: 'object-[center_27%]',
  },
  {
    id: 3,
    alt: 'Aerial view of an emerald green stone-coated roof installation by Lamdec',
    src: '/images/stone-coated-3.jpg',
    webpSrcSet: '/images/stone-coated-3-900.webp 900w, /images/stone-coated-3-1600.webp 986w',
    jpegSrcSet: '/images/stone-coated-3-900.jpg 900w, /images/stone-coated-3-1600.jpg 986w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 986,
    height: 1600,
    objectPositionClass: 'object-[center_46%]',
  },
  {
    id: 4,
    alt: 'Aerial view of a burgundy stone-coated multi-hip roof installed by Lamdec',
    src: '/images/stone-coated-1.jpg',
    webpSrcSet: '/images/stone-coated-1-900.webp 900w, /images/stone-coated-1-1600.webp 918w',
    jpegSrcSet: '/images/stone-coated-1-900.jpg 900w, /images/stone-coated-1-1600.jpg 918w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 918,
    height: 1600,
    objectPositionClass: 'object-[center_52%]',
  },
];

export const GUTTER_SERVICE_SLIDES: ServiceSlideImage[] = [
  {
    id: 1,
    alt: 'Rainwater gutter installation example project on a sloped shingle roof',
    src: '/images/gutter-install-1024.jpg',
    webpSrcSet: '/images/gutter-install-900.webp 900w, /images/gutter-install-1024.webp 1024w',
    jpegSrcSet: '/images/gutter-install-900.jpg 900w, /images/gutter-install-1024.jpg 1024w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 1024,
    height: 1024,
    objectPositionClass: 'object-center',
  },
  {
    id: 2,
    caption: 'Available colours',
    alt: 'Available rainwater gutter colours: Dark Grey, White, Sky Blue, Slate Grey, Terracotta, Off-White, Mid-Blue, Black, Medium Grey, Dark Brown, Soft Pink, and Cream',
    src: '/images/gutter-colours-1600.jpg',
    webpSrcSet: '/images/gutter-colours-900.webp 900w, /images/gutter-colours-1600.webp 1600w',
    jpegSrcSet: '/images/gutter-colours-900.jpg 900w, /images/gutter-colours-1600.jpg 1600w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 1600,
    height: 893,
    containPadded: true,
  },
];

export const CEILING_PANEL_SERVICE_SLIDES: ServiceSlideImage[] = [
  {
    id: 1,
    alt: 'Sloped wood-finish heat-insulating ceiling panels with recessed lights installed by Lamdec',
    src: '/images/ceiling-1.jpg',
    webpSrcSet: '/images/ceiling-1-900.webp 768w',
    jpegSrcSet: '/images/ceiling-1-900.jpg 768w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 768,
    height: 1150,
    objectPositionClass: 'object-[center_25%]',
  },
  {
    id: 2,
    alt: 'Horizontal timber-grain heat-insulating ceiling panels fitted over a sunlit interior bay by Lamdec',
    src: '/images/ceiling-2.jpg',
    webpSrcSet: '/images/ceiling-2-900.webp 684w',
    jpegSrcSet: '/images/ceiling-2-900.jpg 684w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 684,
    height: 1024,
    objectPositionClass: 'object-[center_15%]',
  },
  {
    id: 3,
    alt: 'Outdoor veranda wood-grain heat-insulating ceiling panel installation by Lamdec',
    src: '/images/ceiling-3.jpg',
    webpSrcSet: '/images/ceiling-3-900.webp 768w',
    jpegSrcSet: '/images/ceiling-3-900.jpg 768w',
    sizes: SERVICE_SLIDE_SIZES,
    width: 768,
    height: 1024,
    objectPositionClass: 'object-[center_30%]',
  },
];

/** Line icons shown in place of the 01–04 service numbers */
const SERVICE_ICONS: Record<string, LucideIcon> = {
  '01': Home, // Roofing Shingles
  '02': Layers, // Stone-Coated Roofing
  '03': Droplets, // Rainwater Gutters
  '04': ThermometerSun, // Heat-Insulating Ceiling Panels
};

export const SERVICES_LIST: ServiceItemData[] = [
  {
    number: '01',
    title: 'Roofing Shingles',
    subLabel: 'Supply and Installation',
    copy: 'Premium shingle roofing for homes and commercial buildings, supplied and installed by our own skilled team.',
    photoDesktopSide: 'right',
    staggerOffsetMs: 750,
    slides: SHINGLE_SERVICE_SLIDES,
  },
  {
    number: '02',
    title: 'Stone-Coated Roofing',
    subLabel: 'Supply and Installation',
    copy: 'Durable stone-coated roofing in shake and shingle patterns, supplied and installed by our own skilled team.',
    photoDesktopSide: 'left',
    staggerOffsetMs: 1500,
    slides: STONE_COATED_SERVICE_SLIDES,
  },
  {
    number: '03',
    title: 'Rainwater Gutters',
    subLabel: 'Supply and Installation',
    copy: 'Rainwater gutter systems that carry water cleanly away from your roof and walls, supplied and installed with the same care.',
    photoDesktopSide: 'right',
    staggerOffsetMs: 2250,
    slides: GUTTER_SERVICE_SLIDES,
  },
  {
    number: '04',
    title: 'Heat-Insulating Ceiling Panels',
    subLabel: 'Installation',
    copy: 'Ceiling panels installed to help keep heat out of your building, fitted neatly by our own skilled team.',
    photoDesktopSide: 'left',
    staggerOffsetMs: 3000,
    slides: CEILING_PANEL_SERVICE_SLIDES,
    slotClassName: 'service-slideshow-slot--portrait',
  },
];

interface ServicePhotoSlideshowProps {
  serviceNumber: string;
  serviceTitle: string;
  slides: ServiceSlideImage[];
  staggerOffsetMs: number;
  preloadSubPriorityOffset: number;
  slotClassName?: string;
}

/**
 * Memoized 4-image rightward slideshow slot powered by the shared useRightwardSlideshow hook:
 * - No swipe or drag handling.
 * - Quick tap (<200ms, <10px movement) advances to the next slide moving right and restarts the 3s timer.
 * - Hold (>200ms) pauses on the current slide; releasing restarts the 3s timer without advancing.
 * - Starts staggered relative to Hero (0s) at 0.75s, 1.5s, 2.25s, and 3s offsets.
 */
const ServicePhotoSlideshow: React.FC<ServicePhotoSlideshowProps> = React.memo(
  ({
    serviceNumber,
    serviceTitle,
    slides,
    staggerOffsetMs,
    preloadSubPriorityOffset,
    slotClassName,
  }) => {
    const labelRef = useRef<HTMLSpanElement>(null);
    const hasPlaceholderLabel = Boolean(slides[0]?.label);
    const hasCaptions = !hasPlaceholderLabel && slides.some((s) => Boolean(s.caption));

    const handleSlideActivated = useCallback(
      (index: number) => {
        if (labelRef.current && slides[index]?.label) {
          labelRef.current.textContent = slides[index].label;
        }
      },
      [slides]
    );

    const {
      containerRef: slotContainerRef,
      imgRefs,
      captionRefs,
      indicatorBtnRefs,
      indicatorLineRefs,
      markSlideLoadedAndDecoded,
      handleSlideImageError,
      selectSlide,
      handlePointerDown,
      handlePointerMove,
      handlePointerUp,
      handlePointerCancel,
      handlePointerLeave,
      handleContextMenu,
    } = useRightwardSlideshow({
      slides,
      preloadGroup: 'services',
      preloadSubPriorityOffset,
      slideCount: slides.length,
      staggerOffsetMs,
      activeSlideClass: 'hero-slide--active',
      underSlideClass: 'hero-slide--under',
      activeIndicatorClass: 'service-indicator-line--active',
      activeCaptionClass: hasCaptions ? 'hero-caption--active' : undefined,
      eagerFirstSlide: false,
      onSlideActivated: handleSlideActivated,
    });

    return (
      <div className="service-photo-reveal w-full">
        {/* 4:3 Photo Slot Container */}
        <div
          ref={slotContainerRef}
          data-testid={`service-photo-slot-${serviceNumber}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerLeave}
          onContextMenu={handleContextMenu}
          className={`service-slideshow-slot photo-skeleton-host${
            slotClassName ? ` ${slotClassName}` : ''
          }`}
        >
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
                    slide.containPadded
                      ? 'slideshow-img--contain-padded'
                      : slide.objectPositionClass ?? 'object-center'
                  } ${isFirst ? 'hero-slide--active' : ''}`}
                />
              </picture>
            );
          })}
          </div>

          {/* Per-slide transparent pill fading with its slide (matching Hero pill style) */}
          {hasCaptions && (
            <div
              data-slideshow-ignore-tap="true"
              className="absolute top-3.5 left-3.5 sm:top-5 sm:left-5 z-10 pointer-events-none"
            >
              <div className="relative min-h-[28px] min-w-[160px]">
                {slides.map((slide, index) => {
                  if (!slide.caption) return null;
                  const isFirst = index === 0;
                  return (
                    <span
                      key={slide.id}
                      ref={(el) => {
                        captionRefs.current[index] = el;
                      }}
                      aria-hidden={!isFirst}
                      className={`hero-slide-caption absolute top-0 left-0 inline-flex items-center justify-center whitespace-nowrap font-body text-[12px] font-semibold uppercase tracking-[0.14em] leading-none text-[#2B2724]/85 bg-[#2B2724]/[0.08] px-[14px] py-[8px] rounded-full${
                        isFirst ? ' hero-caption--active' : ''
                      }`}
                    >
                      {slide.caption}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Visible PLACEHOLDER label (only rendered for services that still use placeholders) */}
          {hasPlaceholderLabel && (
            <div
              data-slideshow-ignore-tap="true"
              className="absolute top-4 left-4 right-4 z-10 pointer-events-none flex items-start"
            >
              <span
                ref={labelRef}
                data-testid={`service-placeholder-label-${serviceNumber}`}
                className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#2B2724] bg-[#FFFFFF]/90 px-3 py-1 rounded-[16px] border border-[#C8BFB0]"
              >
                {slides[0].label}
              </span>
            </div>
          )}
        </div>

        {/* Below each photo: four thin lines (2px high, 20px wide, gap 6px), maroon #99193A at 30% with active at 100% */}
        <div
          role="group"
          data-slideshow-ignore-tap="true"
          data-testid={`service-indicators-${serviceNumber}`}
          aria-label={`${serviceTitle} project photos`}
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
                data-testid={`service-indicator-${serviceNumber}-${index}`}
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
  },
  () => true
);

/**
 * SECTION 2: SERVICES
 * - Editorial numbered list of four services (01 Roofing Shingles, 02 Stone-Coated Roofing,
 *   03 Rainwater Gutters, 04 Heat-Insulating Ceiling Panels).
 * - Powered by the shared useRightwardSlideshow hook with staggered starts (600ms, 1200ms, 1800ms, 2400ms)
 *   and 3s intervals.
 * - Each row reveals as ONE GSAP timeline with at most 3 targets (divider, text block, photo slot).
 */
export const ServicesSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Scroll Reveal Animation: animate divider and text block synced at ScrollTrigger start 'top 85%' (photos stay visible immediately)
  useLayoutEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const rows = rowRefs.current.filter((r): r is HTMLDivElement => r !== null);

    const ctx = gsap.context(() => {
      const reduced = isReducedMotionPreferred();

      rows.forEach((row) => {
        const divider = row.querySelector<HTMLElement>('.service-row-divider');
        const textBlock = row.querySelector<HTMLElement>('.service-text-block');
        const targets = [divider, textBlock].filter(
          (el): el is HTMLElement => el !== null
        );

        if (targets.length > 0) {
          if (reduced) {
            gsap.fromTo(
              targets,
              { opacity: 0 },
              {
                opacity: 1,
                duration: 0.25,
                ease: 'power1.out',
                scrollTrigger: {
                  trigger: row,
                  start: 'top 85%',
                  once: true,
                },
              }
            );
          } else {
            gsap.set(targets, { opacity: 0, y: 14, force3D: true });
            ScrollTrigger.create({
              trigger: row,
              start: 'top 85%',
              once: true,
              onEnter: () => {
                gsap.to(targets, {
                  opacity: 1,
                  duration: 0.68,
                  stagger: 0.05,
                  ease: 'power1.out',
                  overwrite: 'auto',
                });
                gsap.to(targets, {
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
      });

      ScrollTrigger.refresh();
    }, sectionEl);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section
      id="services"
      ref={sectionRef}
      aria-labelledby="services-heading"
      className="relative z-[5] -mt-8 rounded-t-[32px] pt-16 pb-10 sm:pt-24 sm:pb-16 bg-[#FFFFFF] border-b border-[#D9D2C5] overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-[20px] sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="w-full flex flex-col items-start text-left pb-12 sm:pb-16">
          <span className="block font-body text-[12px] uppercase tracking-[0.14em] font-semibold text-[#99193A] mb-3">
            SERVICES
          </span>
          <h2
            id="services-heading"
            className="font-display text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.12] font-normal text-[#2B2724] text-balance"
          >
            Installed by our own skilled team.
          </h2>
        </div>

        {/* Editorial Numbered List of 4 Services */}
        <div>
          {SERVICES_LIST.map((service, index) => {
            const isPhotoLeftDesktop = service.photoDesktopSide === 'left';

            return (
              <div
                key={service.number}
                ref={(el) => {
                  rowRefs.current[index] = el;
                }}
                data-testid={`service-row-${service.number}`}
                className="service-row relative py-[32px] lg:py-[48px] grid grid-cols-1 lg:grid-cols-12 gap-y-8 lg:gap-x-12 lg:items-center"
              >
                {/* Target 1: 1px #D9D2C5 row divider */}
                <div
                  aria-hidden="true"
                  className="service-row-divider absolute top-0 left-0 right-0 h-[1px] bg-[#D9D2C5]"
                />

                {/* Target 2: Text Block (DOM first so mobile is always: number, title, sub-label, copy -> photo below) */}
                <div
                  className={`service-text-block lg:col-span-6 flex flex-col items-start text-left ${
                    isPhotoLeftDesktop ? 'lg:order-2 lg:pl-4' : 'lg:order-1 lg:pr-4'
                  }`}
                >
                  {(() => {
                    const ServiceIcon = SERVICE_ICONS[service.number] ?? Home;
                    return (
                      <ServiceIcon
                        data-testid={`service-icon-${service.number}`}
                        aria-hidden="true"
                        size={28}
                        strokeWidth={1.5}
                        className="text-[#99193A] mb-4 block shrink-0"
                      />
                    );
                  })()}

                  <div className="mb-3">
                    <h3 className="font-display text-[28px] sm:text-[34px] leading-[1.16] font-normal text-[#2B2724] mb-1.5">
                      {service.title}
                    </h3>
                    <p className="font-body text-[13px] leading-[1.4] font-semibold text-[#99193A] m-0">
                      {service.subLabel}
                    </p>
                  </div>

                  <p className="font-body text-[16px] leading-[1.65] font-normal text-[#2B2724] max-w-[46ch] m-0">
                    {service.copy}
                  </p>
                </div>

                {/* Target 3: Photo Slot Block (4:3 aspect-ratio, 16px radius, 4-image rightward slideshow + maroon indicators below) */}
                <div
                  className={`service-photo-block lg:col-span-6 w-full ${
                    isPhotoLeftDesktop ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <ServicePhotoSlideshow
                    serviceNumber={service.number}
                    serviceTitle={service.title}
                    slides={service.slides}
                    staggerOffsetMs={service.staggerOffsetMs}
                    preloadSubPriorityOffset={index}
                    slotClassName={service.slotClassName}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
