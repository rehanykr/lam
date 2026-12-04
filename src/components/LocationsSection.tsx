import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from '../animation/gsap';
import { useLiquidGlass } from '../animation/liquidGlass';
import { tabContentOut } from '../animation/tabs';
import {
  OFFICES_DATA,
  EMAIL_ADDRESS,
  EMAIL_HREF,
  buildGoogleMapsSearchUrl,
  buildGoogleMapsEmbedUrl,
} from '../utils/quoteLogic';
import {
  registerPostLoadIframe,
  prioritizeIframe,
} from '../utils/imagePreloader';
import {
  completeSkeletonHandoff,
} from '../utils/usePhotoEffects';

type LocationTab = 'malappuram' | 'nadapuram';

interface LocationsTabBarProps {
  onRequestSwitch: (nextTab: LocationTab) => boolean;
}

/**
 * Memoized Segmented Tab Bar for Locations ("Malappuram" and "Nadapuram").
 * - Never re-renders or remounts on tab switch.
 * - Backdrop blur sits on a dedicated static background layer (.locations-segmented-bg).
 * - One always-mounted sliding white pill (.locations-segmented-pill) positioned via
 *   transform: translateX(...) translateZ(0) and width, measured from button refs on mount,
 *   resize, and after fonts load (initial position set with no transition).
 */
const LocationsTabBar: React.FC<LocationsTabBarProps> = React.memo(
  ({ onRequestSwitch }) => {
    const activeTabRef = useRef<LocationTab>('malappuram');
    const malappuramTabRef = useRef<HTMLButtonElement>(null);
    const nadapuramTabRef = useRef<HTMLButtonElement>(null);
    const pillRef = useRef<HTMLSpanElement>(null);
    const trackRef = useRef<HTMLSpanElement>(null);
    // Liquid Glass on the track and the sliding maroon pill (refraction on Chromium,
    // frosted blur elsewhere)
    useLiquidGlass([
      [trackRef, { id: 'lg-locations-track', scale: -18 }],
      [pillRef, { id: 'lg-locations-pill', scale: -26 }],
    ]);

    const updatePillPosition = useCallback((tab: LocationTab, animate: boolean) => {
      const targetBtn =
        tab === 'malappuram' ? malappuramTabRef.current : nadapuramTabRef.current;
      const pillEl = pillRef.current;
      if (!targetBtn || !pillEl) return;

      const x = targetBtn.offsetLeft;
      const width = targetBtn.offsetWidth;

      if (!animate) {
        pillEl.classList.remove('locations-segmented-pill--animated');
        pillEl.style.width = `${width}px`;
        pillEl.style.transform = `translateX(${x}px) translateZ(0)`;
        // Force synchronous reflow so initial position commits before enabling transition
        void pillEl.offsetWidth;
        pillEl.classList.add('locations-segmented-pill--animated');
      } else {
        pillEl.classList.add('locations-segmented-pill--animated');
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
      (nextTab: LocationTab, moveFocus: boolean) => {
        if (nextTab === activeTabRef.current) return;

        // Ask content panel if switch can start (ignored if a switch is already animating)
        const didStart = onRequestSwitch(nextTab);
        if (!didStart) return;

        activeTabRef.current = nextTab;

        const malappuramBtn = malappuramTabRef.current;
        const nadapuramBtn = nadapuramTabRef.current;
        const isMalappuram = nextTab === 'malappuram';

        if (malappuramBtn) {
          malappuramBtn.setAttribute('aria-selected', isMalappuram ? 'true' : 'false');
          malappuramBtn.tabIndex = isMalappuram ? 0 : -1;
          malappuramBtn.classList.toggle('locations-tab-btn--active', isMalappuram);
          malappuramBtn.classList.toggle('locations-tab-btn--inactive', !isMalappuram);
        }

        if (nadapuramBtn) {
          nadapuramBtn.setAttribute('aria-selected', !isMalappuram ? 'true' : 'false');
          nadapuramBtn.tabIndex = !isMalappuram ? 0 : -1;
          nadapuramBtn.classList.toggle('locations-tab-btn--active', !isMalappuram);
          nadapuramBtn.classList.toggle('locations-tab-btn--inactive', isMalappuram);
        }

        const prefersReducedMotion =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        updatePillPosition(nextTab, !prefersReducedMotion);

        if (moveFocus) {
          if (isMalappuram) {
            malappuramBtn?.focus();
          } else {
            nadapuramBtn?.focus();
          }
        }
      },
      [onRequestSwitch, updatePillPosition]
    );

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next: LocationTab =
            activeTabRef.current === 'malappuram' ? 'nadapuram' : 'malappuram';
          triggerTabSwitch(next, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          triggerTabSwitch('malappuram', true);
        } else if (e.key === 'End') {
          e.preventDefault();
          triggerTabSwitch('nadapuram', true);
        }
      },
      [triggerTabSwitch]
    );

    return (
      <div
        role="tablist"
        aria-label="Lamdec office locations"
        onKeyDown={handleKeyDown}
        className="locations-segmented-control mx-auto"
      >
        {/* Static background layer with backdrop-filter: never animated, transitioned, or opacity-changed */}
        <span ref={trackRef} aria-hidden="true" className="locations-segmented-bg" />

        {/* Single always-mounted sliding white pill */}
        <span
          ref={pillRef}
          aria-hidden="true"
          className="locations-segmented-pill"
        />

        <button
          ref={malappuramTabRef}
          id="tab-office-malappuram"
          role="tab"
          type="button"
          aria-selected={true}
          aria-controls="panel-office-location"
          tabIndex={0}
          onClick={() => triggerTabSwitch('malappuram', false)}
          className="locations-tab-btn locations-tab-btn--active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#99193A]"
        >
          Malappuram
        </button>

        <button
          ref={nadapuramTabRef}
          id="tab-office-nadapuram"
          role="tab"
          type="button"
          aria-selected={false}
          aria-controls="panel-office-location"
          tabIndex={-1}
          onClick={() => triggerTabSwitch('nadapuram', false)}
          className="locations-tab-btn locations-tab-btn--inactive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#99193A]"
        >
          Nadapuram
        </button>
      </div>
    );
  },
  () => true
);

/**
 * SECTION 6: LOCATIONS
 * - Two tabs: "Malappuram" and "Nadapuram".
 * - Both office map iframes stay mounted (lazy-loaded) and stacked in the same box
 *   (16:10 on desktop, 4:3 on mobile, radius 24px), crossfading opacity (0.4s) and toggling
 *   pointer-events so neither iframe reloads or flashes white.
 * - "Open in Google Maps" button always points to
 *   https://www.google.com/maps/search/?api=1&query=ENCODED_ADDRESS for the active office.
 */
export const LocationsSection: React.FC = () => {
  const [displayedTab, setDisplayedTab] = useState<LocationTab>('malappuram');
  const [activeMapTab, setActiveMapTab] = useState<LocationTab>('malappuram');
  const [loadedMaps, setLoadedMaps] = useState<Record<LocationTab, boolean>>({
    malappuram: false,
    nadapuram: false,
  });
  const [minPanelHeight, setMinPanelHeight] = useState<number>(0);

  const sectionRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const detailsColRef = useRef<HTMLDivElement>(null);
  const mapCardRef = useRef<HTMLDivElement>(null);
  const mapSkeletonRef = useRef<HTMLDivElement>(null);
  const iframeRefs = useRef<Record<LocationTab, HTMLIFrameElement | null>>({
    malappuram: null,
    nadapuram: null,
  });
  const tabHeightsRef = useRef<{ malappuram: number; nadapuram: number }>({
    malappuram: 0,
    nadapuram: 0,
  });
  const lastViewportWidthRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerWidth : 0
  );
  const isAnimatingRef = useRef<boolean>(false);
  const hasSwitchedRef = useRef<boolean>(false);

  // Register both Google Maps iframes for post-load preloading (Malappuram first, Nadapuram right after)
  useEffect(() => {
    let cancelled = false;
    const cleanups: (() => void)[] = [];

    OFFICES_DATA.forEach((office, index) => {
      const officeId = office.id as LocationTab;
      const iframeEl = iframeRefs.current[officeId];
      if (!iframeEl) return;

      const markLoaded = () => {
        if (cancelled) return;
        setLoadedMaps((prev) =>
          prev[officeId] ? prev : { ...prev, [officeId]: true }
        );
      };

      cleanups.push(
        registerPostLoadIframe(
          iframeEl,
          'locations',
          {
            src: buildGoogleMapsEmbedUrl(office.mapQuery),
            onLoaded: markLoaded,
            onError: markLoaded,
          },
          index
        )
      );
    });

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
    };
  }, []);

  const activeOffice =
    OFFICES_DATA.find((o) => o.id === displayedTab) || OFFICES_DATA[0];

  const measurePanelHeight = useCallback((tab: LocationTab) => {
    const panelEl = panelRef.current;
    if (!panelEl) return;

    const prevMinHeight = panelEl.style.minHeight;
    const needsReset = Boolean(prevMinHeight && prevMinHeight !== '0px');
    if (needsReset) {
      panelEl.style.minHeight = '0px';
    }
    const naturalHeight = Math.ceil(panelEl.offsetHeight);
    if (needsReset) {
      panelEl.style.minHeight = prevMinHeight;
    }

    if (naturalHeight > 0) {
      tabHeightsRef.current[tab] = naturalHeight;
      const taller = Math.max(
        tabHeightsRef.current.malappuram,
        tabHeightsRef.current.nadapuram
      );
      setMinPanelHeight((prev) => (prev !== taller ? taller : prev));
    }
  }, []);

  // Measure taller panel height on mount, width change, and font load so the page never jumps
  useLayoutEffect(() => {
    measurePanelHeight(displayedTab);

    let rafId = 0;
    const handleResize = () => {
      const currentWidth = window.innerWidth;
      if (currentWidth === lastViewportWidthRef.current) return;
      lastViewportWidthRef.current = currentWidth;
      const otherTab: LocationTab =
        displayedTab === 'malappuram' ? 'nadapuram' : 'malappuram';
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

  // Handle tab switch request from LocationsTabBar
  const { contextSafe: sectionSafe } = useGSAP({ scope: sectionRef });

  const handleRequestSwitch = useCallback(sectionSafe((nextTab: LocationTab): boolean => {
    // Ignore clicks mid-animation
    if (isAnimatingRef.current) {
      return false;
    }

    const detailsEl = detailsColRef.current;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Crossfade map iframe immediately and prioritize loading if still queued
    setActiveMapTab(nextTab);
    void prioritizeIframe(iframeRefs.current[nextTab]);

    if (prefersReducedMotion || !detailsEl) {
      if (detailsEl) {
        const items = detailsEl.querySelectorAll<HTMLElement>('.location-detail-item');
        const dividers = detailsEl.querySelectorAll<HTMLElement>('.location-detail-divider');
        gsap.killTweensOf(detailsEl);
        gsap.killTweensOf(items);
        gsap.killTweensOf(dividers);
        gsap.set(items, { clearProps: 'transform,opacity' });
        gsap.set(dividers, { clearProps: 'transform,opacity' });
      }
      hasSwitchedRef.current = false;
      isAnimatingRef.current = false;
      setDisplayedTab(nextTab);
      return true;
    }

    isAnimatingRef.current = true;
    hasSwitchedRef.current = true;

    const currentItems = detailsEl.querySelectorAll<HTMLElement>('.location-detail-item');
    const currentDividers = detailsEl.querySelectorAll<HTMLElement>('.location-detail-divider');
    gsap.killTweensOf(detailsEl);
    gsap.killTweensOf(currentItems);
    gsap.killTweensOf(currentDividers);

    // Old details fade out (opacity only, 0.15s, no movement), then swap
    tabContentOut(currentItems, 1, () => {
      setDisplayedTab(nextTab);
    }, { x: 0, duration: 0.15 });

    return true;
  }), []);

  // On tab switch (as originally): the new office details slide in from the left
  // (-24px, 0.07s stagger) while the dividers draw left to right
  useGSAP(() => {
    const detailsEl = detailsColRef.current;
    if (!detailsEl || !hasSwitchedRef.current) return;
    hasSwitchedRef.current = false;

    const newItems = detailsEl.querySelectorAll<HTMLElement>('.location-detail-item');
    const dividers = detailsEl.querySelectorAll<HTMLElement>('.location-detail-divider');
    gsap.killTweensOf([detailsEl, ...newItems, ...dividers]);
    gsap.set([...newItems, ...dividers], { clearProps: 'transform,opacity' });
    ScrollTrigger.refresh();

    if (prefersReducedMotion() || newItems.length === 0) {
      isAnimatingRef.current = false;
      return;
    }

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out', duration: 0.5 },
      onComplete: () => {
        isAnimatingRef.current = false;
      },
    });
    if (dividers.length > 0) {
      tl.fromTo(dividers, { scaleX: 0 }, { scaleX: 1, clearProps: 'transform' }, 0);
    }
    tl.fromTo(
      newItems,
      { opacity: 0, x: -24 },
      { opacity: 1, x: 0, stagger: 0.07, force3D: true, clearProps: 'transform,opacity' },
      0
    );
  }, { dependencies: [displayedTab], scope: sectionRef });

  // Permanently stop map skeleton shimmer animation once active iframe finishes loading
  useEffect(() => {
    if (loadedMaps[activeMapTab] && mapSkeletonRef.current) {
      completeSkeletonHandoff(mapSkeletonRef.current);
    }
  }, [loadedMaps, activeMapTab]);

  return (
    <section
      id="locations"
      ref={sectionRef}
      aria-labelledby="locations-heading"
      className="py-16 sm:py-24 bg-[#FFFFFF] border-b border-[#D9D2C5] overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-[20px] sm:px-6 lg:px-8">
        {/* Static Editorial Header + Centred Never-Remounting Segmented Tab Bar */}
        <div className="flex flex-col items-center text-center gap-8 pb-10 border-b border-[#D9D2C5]">
          <div data-reveal className="w-full flex flex-col items-start text-left">
            <span className="block text-[12px] uppercase tracking-[0.16em] font-semibold text-[#99193A] tabular-nums mb-3">
              Locations
            </span>
            <h2
              id="locations-heading"
              className="font-display text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.12] font-normal text-[#2B2724] text-balance"
            >
              Our offices in Kerala.
            </h2>
          </div>

          <LocationsTabBar onRequestSwitch={handleRequestSwitch} />
        </div>

        <div
          id="panel-office-location"
          ref={panelRef}
          role="tabpanel"
          aria-labelledby={
            displayedTab === 'malappuram' ? 'tab-office-malappuram' : 'tab-office-nadapuram'
          }
          style={{ minHeight: minPanelHeight > 0 ? `${minPanelHeight}px` : undefined }}
          className="pt-12 sm:pt-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
        >
          {/* Office details column (staggered items animate only opacity and horizontal transform) */}
          <div ref={detailsColRef} data-reveal-group=".location-detail-item" className="lg:col-span-5 space-y-6 min-w-0">
            {/* 1. Office Name */}
            <h3 className="location-detail-item font-display text-[28px] sm:text-[32px] leading-[1.18] font-normal text-[#2B2724]">
              {activeOffice.officeName}
            </h3>

            {/* Straight 1px divider line: draws left-to-right (scaleX 0 to 1, origin-left) and never moves vertically */}
            <span
              aria-hidden="true"
              className="location-detail-divider block h-[1px] w-full bg-[#D9D2C5] origin-left"
            />

            <dl className="space-y-5 pt-2">
              {/* 2. Address */}
              <div className="location-detail-item">
                <dt className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#57504B] mb-1">
                  Address
                </dt>
                <dd className="text-[16px] text-[#2B2724] font-medium break-words">
                  {activeOffice.address}
                </dd>
              </div>

              {/* 3. Phone (& Email) */}
              <div className="location-detail-item space-y-5">
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#57504B] mb-1">
                    Phone
                  </dt>
                  <dd>
                    <a
                      href={activeOffice.phoneHref}
                      aria-label={`Call ${activeOffice.officeName} on ${activeOffice.phoneDisplay}`}
                      className="inline-flex items-center min-h-[48px] text-[17px] font-semibold text-[#99193A] hover:text-[#7D142F] no-underline hover:underline underline-offset-4 decoration-[#99193A] transition-colors duration-250 ease-out tabular-nums pointer-events-auto select-text"
                    >
                      Call {activeOffice.phoneDisplay}
                    </a>
                  </dd>
                </div>

                <div>
                  <dt className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#57504B] mb-1">
                    Email
                  </dt>
                  <dd>
                    <a
                      href={EMAIL_HREF}
                      className="inline-flex items-center min-h-[48px] text-[16px] font-semibold text-[#99193A] hover:text-[#7D142F] no-underline hover:underline underline-offset-4 decoration-[#99193A] transition-colors duration-250 ease-out break-all"
                    >
                      {EMAIL_ADDRESS}
                    </a>
                  </dd>
                </div>
              </div>
            </dl>

            {/* 4. Open in Google Maps link */}
            <div className="location-detail-item pt-2">
              <a
                href={buildGoogleMapsSearchUrl(activeOffice.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-[48px] text-[14px] font-semibold text-[#99193A] hover:text-[#7D142F] no-underline hover:underline underline-offset-4 decoration-[#99193A] transition-colors duration-250 ease-out whitespace-nowrap"
              >
                Open in Google Maps
              </a>
            </div>
          </div>

          {/* Stacked, preloaded Google Maps iframes (4:3 on mobile, 16:10 on desktop, radius 24px) */}
          <div className="lg:col-span-7 min-w-0">
            <div
              ref={mapCardRef}
              data-photo-managed="true"
              className="rounded-[24px] overflow-hidden border border-[#D9D2C5] bg-[#D9D2C5] shadow-[0_8px_32px_rgba(43,39,36,0.10)]"
            >
              <div className="px-4 py-2.5 bg-[#EFECE6] border-b border-[#D9D2C5] flex items-center justify-between gap-2 text-[12px] text-[#57504B]">
                <span className="min-w-0 truncate">
                  Map query: <strong>{activeOffice.mapQuery}</strong>
                </span>
                <span className="uppercase tracking-[0.1em] shrink-0">{activeOffice.city}</span>
              </div>

              {/* Stone-coloured placeholder box with shimmer skeleton while loading, both iframes stacked and fading over 500ms ease-out */}
              <div
                ref={mapSkeletonRef}
                data-photo-loaded={loadedMaps[activeMapTab] ? 'true' : 'false'}
                className="photo-skeleton-host aspect-[4/3] lg:aspect-[16/10] w-full relative bg-[#D9D2C5] overflow-hidden"
              >
                {OFFICES_DATA.map((office) => {
                  const officeId = office.id as LocationTab;
                  const isActiveMap = activeMapTab === officeId;
                  const isMapLoaded = Boolean(loadedMaps[officeId]);
                  const markMapLoaded = () => {
                    if (!iframeRefs.current[officeId]?.getAttribute('src')) return;
                    setLoadedMaps((prev) =>
                      prev[officeId] ? prev : { ...prev, [officeId]: true }
                    );
                  };
                  return (
                    <iframe
                      key={office.id}
                      ref={(el) => {
                        iframeRefs.current[officeId] = el;
                      }}
                      title={`Google Map for ${office.officeName}`}
                      width="800"
                      height="500"
                      data-testid={`location-map-${officeId}`}
                      data-loaded={isMapLoaded ? 'true' : 'false'}
                      referrerPolicy="no-referrer-when-downgrade"
                      aria-hidden={!isActiveMap}
                      tabIndex={isActiveMap ? 0 : -1}
                      onLoad={markMapLoaded}
                      onError={markMapLoaded}
                      className={`absolute inset-0 w-full h-full border-0 block motion-reduce:transition-none ${
                        isActiveMap
                          ? '[transition:opacity_500ms_ease-out,visibility_0s_linear_0s] visible pointer-events-auto'
                          : '[transition:opacity_500ms_ease-out,visibility_0s_linear_500ms] invisible pointer-events-none'
                      } ${
                        isActiveMap && isMapLoaded
                          ? 'opacity-100 z-[2]'
                          : 'opacity-0 z-[1]'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
