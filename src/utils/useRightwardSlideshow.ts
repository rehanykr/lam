import React, { useEffect, useRef, useCallback } from 'react';
import {
  SlideshowPreloadGroup,
  ImageSourceConfig,
  registerHeroImages,
  registerPostLoadImage,
  prioritizeImage,
  loadAndDecodeImage,
} from './imagePreloader';
import { markFrameMediaLoaded } from './usePhotoEffects';
import { gsap, Flip, Draggable, useGSAP, d, DUR, EASE, MQ } from '../animation/gsap';

export const SLIDESHOW_INTERVAL_MS = 3000;
export const HOLD_THRESHOLD_MS = 200;
export const TAP_MAX_MOVEMENT_PX = 10;

export interface SlideshowSlideSource {
  src: string;
  webpSrcSet?: string;
  jpegSrcSet?: string;
  sizes?: string;
}

/**
 * Generates a neutral warm-stone (#D9D2C5) architectural placeholder SVG data URI.
 * Used as the automatic fallback whenever a slideshow source image fails to load.
 */
export function buildBrandedSlideFallbackSvg(
  width = 1600,
  height = 900,
  label = 'Lamdec Roofing'
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">
    <rect width="${width}" height="${height}" fill="#D9D2C5"/>
    <line x1="0" y1="${height}" x2="${width}" y2="0" stroke="#C7BEB0" stroke-width="1"/>
    <line x1="0" y1="0" x2="${width}" y2="${height}" stroke="#C7BEB0" stroke-width="1"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export interface RightwardSlideshowOptions {
  slides: ReadonlyArray<SlideshowSlideSource>;
  preloadGroup: SlideshowPreloadGroup;
  preloadSubPriorityOffset?: number;
  slideCount: number;
  staggerOffsetMs: number;
  activeSlideClass: string;
  underSlideClass: string;
  activeIndicatorClass: string;
  activeCaptionClass?: string;
  eagerFirstSlide?: boolean;
  isActiveTab?: boolean;
  onSlideActivated?: (index: number) => void;
}

export interface RightwardSlideshowBindings {
  containerRef: React.RefObject<HTMLDivElement | null>;
  imgRefs: React.MutableRefObject<(HTMLImageElement | null)[]>;
  captionRefs: React.MutableRefObject<(HTMLElement | null)[]>;
  indicatorBtnRefs: React.MutableRefObject<(HTMLButtonElement | null)[]>;
  indicatorLineRefs: React.MutableRefObject<(HTMLElement | null)[]>;
  markSlideLoadedAndDecoded: (index: number, imgEl?: HTMLImageElement | null) => void;
  handleSlideImageError: (index: number, imgEl?: HTMLImageElement | null) => void;
  selectSlide: (index: number, e?: React.MouseEvent<HTMLElement>) => void;
  advanceNextOnTap: () => void;
  handlePointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  handlePointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  handlePointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
  handlePointerCancel: () => void;
  handlePointerLeave: () => void;
  handleContextMenu: (e: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Shared slideshow controller meeting all requirements:
 * - Advances only while slideshow is at least 30% visible (IntersectionObserver threshold: 0.3).
 * - Pauses when off screen or when the tab is hidden, resuming on return.
 * - Does not advance to a slide until its image has loaded; stays on current slide until ready.
 * - Stack slides in one position and fade with opacity only.
 * - Keeps staggered starts, 3-second timing, tap for next, and hold to pause.
 */
export function useRightwardSlideshow({
  slides,
  preloadGroup,
  preloadSubPriorityOffset = 0,
  slideCount,
  staggerOffsetMs,
  activeSlideClass,
  underSlideClass,
  activeIndicatorClass,
  activeCaptionClass,
  eagerFirstSlide = false,
  isActiveTab = true,
  onSlideActivated,
}: RightwardSlideshowOptions): RightwardSlideshowBindings {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>(Array(slideCount).fill(null));
  const captionRefs = useRef<(HTMLElement | null)[]>(Array(slideCount).fill(null));
  const indicatorBtnRefs = useRef<(HTMLButtonElement | null)[]>(
    Array(slideCount).fill(null)
  );
  const indicatorLineRefs = useRef<(HTMLElement | null)[]>(
    Array(slideCount).fill(null)
  );

  const activeIndexRef = useRef<number>(0);
  const desiredIndexRef = useRef<number>(0);
  const selectionEpochRef = useRef<number>(0);
  const loadedSlidesRef = useRef<boolean[]>(Array(slideCount).fill(false));
  const prevIsActiveTabRef = useRef<boolean>(isActiveTab);
  const slidesRef = useRef(slides);
  slidesRef.current = slides;

  const timerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const transitionCleanupTimerRef = useRef<number | null>(null);
  const isHoldingRef = useRef<boolean>(false);
  const hasStartedOnceRef = useRef<boolean>(false);
  const isInViewRef = useRef<boolean>(eagerFirstSlide);
  const isActiveTabRef = useRef<boolean>(isActiveTab);
  isActiveTabRef.current = isActiveTab;
  const isTabVisibleRef = useRef<boolean>(
    typeof document !== 'undefined' ? !document.hidden : true
  );
  const prefersReducedMotionRef = useRef<boolean>(
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const onSlideActivatedRef = useRef(onSlideActivated);
  onSlideActivatedRef.current = onSlideActivated;

  const pointerStateRef = useRef<{
    x: number;
    y: number;
    startTime: number;
    pointerId: number;
    active: boolean;
    movedBeyondThreshold: boolean;
    isHoldPaused: boolean;
  }>({
    x: 0,
    y: 0,
    startTime: 0,
    pointerId: -1,
    active: false,
    movedBeyondThreshold: false,
    isHoldPaused: false,
  });

  const clearSlideTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const clearTransitionCleanupTimer = useCallback(() => {
    if (transitionCleanupTimerRef.current !== null) {
      window.clearTimeout(transitionCleanupTimerRef.current);
      transitionCleanupTimerRef.current = null;
    }
  }, []);

  const setSlideReady = useCallback(
    (index: number, imgEl?: HTMLImageElement | null) => {
      loadedSlidesRef.current[index] = true;
      const targetImg = imgEl ?? imgRefs.current[index];
      if (targetImg && targetImg.dataset.slideLoaded !== 'true') {
        targetImg.dataset.slideLoaded = 'true';
      }
      if (index === 0 || index === activeIndexRef.current) {
        const containerEl = containerRef.current;
        if (containerEl) {
          if (preloadGroup !== 'hero') {
            containerEl.dataset.photoLoaded = 'true';
            containerEl.dataset.photoSkeletonIdle = 'true';
          }
          markFrameMediaLoaded(containerEl);
        }
      }
    },
    [preloadGroup]
  );

  const markSlideLoadedAndDecoded = useCallback(
    (index: number, imgEl?: HTMLImageElement | null) => {
      const targetImg = imgEl ?? imgRefs.current[index];
      if (loadedSlidesRef.current[index]) {
        setSlideReady(index, targetImg);
        return;
      }
      if (!targetImg) {
        setSlideReady(index, null);
        return;
      }
      void loadAndDecodeImage(targetImg)
        .then(() => {
          setSlideReady(index, targetImg);
        })
        .catch(() => {
          setSlideReady(index, targetImg);
        });
    },
    [setSlideReady]
  );

  const handleSlideImageError = useCallback(
    (index: number, imgEl?: HTMLImageElement | null) => {
      const targetImg = imgEl ?? imgRefs.current[index];
      if (!targetImg) {
        setSlideReady(index, null);
        return;
      }

      if (targetImg.dataset.fallbackApplied === 'true') {
        setSlideReady(index, targetImg);
        return;
      }
      targetImg.dataset.fallbackApplied = 'true';

      const parentEl = targetImg.parentElement;
      if (parentEl && parentEl.tagName === 'PICTURE') {
        const sources = parentEl.querySelectorAll('source');
        sources.forEach((sourceEl) => {
          sourceEl.removeAttribute('srcset');
          sourceEl.removeAttribute('sizes');
        });
      }

      targetImg.removeAttribute('srcset');
      targetImg.removeAttribute('sizes');

      const w = targetImg.width || 1600;
      const h = targetImg.height || 900;
      const fallbackLabel = targetImg.alt || 'Lamdec Roofing';
      targetImg.src = buildBrandedSlideFallbackSvg(w, h, fallbackLabel);
      setSlideReady(index, targetImg);
    },
    [setSlideReady]
  );

  const isSlideLoaded = useCallback((index: number): boolean => {
    if (loadedSlidesRef.current[index]) {
      const imgEl = imgRefs.current[index];
      if (imgEl && imgEl.dataset.slideLoaded !== 'true') {
        imgEl.dataset.slideLoaded = 'true';
      }
      return true;
    }
    const imgEl = imgRefs.current[index];
    if (imgEl && imgEl.getAttribute('src') && imgEl.complete && imgEl.naturalWidth > 0) {
      markSlideLoadedAndDecoded(index, imgEl);
      return false;
    }
    return false;
  }, [markSlideLoadedAndDecoded]);

  // Register slideshow images with the centralized imagePreloader
  useEffect(() => {
    const configs: ImageSourceConfig[] = slidesRef.current.map((slide, i) => ({
      src: slide.src,
      webpSrcSet: slide.webpSrcSet,
      jpegSrcSet: slide.jpegSrcSet,
      sizes: slide.sizes,
      onDecoded: (el) => {
        setSlideReady(i, el);
      },
      onError: (el) => {
        handleSlideImageError(i, el);
      },
    }));

    // Handle already-cached images immediately so they never stay stuck invisible
    for (let i = 0; i < slideCount; i++) {
      const imgEl = imgRefs.current[i];
      if (imgEl && imgEl.getAttribute('src') && imgEl.complete && imgEl.naturalWidth > 0) {
        markSlideLoadedAndDecoded(i, imgEl);
      }
    }

    if (preloadGroup === 'hero') {
      return registerHeroImages(imgRefs.current, configs);
    }

    const cleanups: (() => void)[] = [];
    for (let i = 0; i < slideCount; i++) {
      const imgEl = imgRefs.current[i];
      const cfg = configs[i];
      if (!imgEl || !cfg) continue;
      const subPriority =
        i === 0 ? preloadSubPriorityOffset : 100 + preloadSubPriorityOffset * 10 + i;
      cleanups.push(
        registerPostLoadImage(
          imgEl,
          preloadGroup,
          cfg,
          subPriority
        )
      );
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [
    handleSlideImageError,
    markSlideLoadedAndDecoded,
    preloadGroup,
    preloadSubPriorityOffset,
    setSlideReady,
    slideCount,
  ]);

  // Dot indicators: toggle the active class and Flip from the previous layout so the
  // active dot smoothly widens (scaleX) and changes colour
  const setIndicatorsDom = useCallback(
    (targetIndex: number, animate: boolean) => {
      const lines = indicatorLineRefs.current.filter((el): el is HTMLElement => el !== null);
      if (lines.length === 0) return;
      const state =
        animate && !prefersReducedMotionRef.current
          ? Flip.getState(lines, { props: 'backgroundColor' })
          : null;
      lines.forEach((el, i) => el.classList.toggle(activeIndicatorClass, i === targetIndex));
      if (state) {
        Flip.from(state, { duration: DUR.slow, ease: EASE, scale: true, simple: true });
      }
    },
    [activeIndicatorClass]
  );

  // Captions crossfade with their slide
  const setCaptionsDom = useCallback(
    (targetIndex: number, animate: boolean) => {
      if (!activeCaptionClass) return;
      captionRefs.current.forEach((captionEl, i) => {
        if (!captionEl) return;
        const isTarget = i === targetIndex;
        captionEl.classList.toggle(activeCaptionClass, isTarget);
        captionEl.setAttribute('aria-hidden', isTarget ? 'false' : 'true');
        gsap.to(captionEl, {
          opacity: isTarget ? 1 : 0,
          duration: animate ? d(DUR.slow) : 0,
          ease: EASE,
          overwrite: 'auto',
        });
      });
    },
    [activeCaptionClass]
  );

  // Set by a completed swipe: the incoming slide is already fully visible, so skip its fade
  const skipNextFadeRef = useRef(false);

  const applyIndicatorSelectionDom = useCallback(
    (targetIndex: number) => {
      setIndicatorsDom(targetIndex, true);
      for (let i = 0; i < slideCount; i++) {
        const isTarget = i === targetIndex;
        const btnEl = indicatorBtnRefs.current[i];
        if (btnEl) {
          if (isTarget) {
            btnEl.setAttribute('aria-current', 'true');
          } else {
            btnEl.removeAttribute('aria-current');
          }
        }
      }
    },
    [setIndicatorsDom, slideCount]
  );

  // Apply fade/slide transition directly on DOM nodes and promote only active + outgoing slides transiently
  const applySlideDomState = useCallback(
    (targetIndex: number) => {
      const prevIndex = activeIndexRef.current;
      desiredIndexRef.current = targetIndex;
      if (targetIndex === prevIndex) {
        applyIndicatorSelectionDom(targetIndex);
        return;
      }
      activeIndexRef.current = targetIndex;
      clearTransitionCleanupTimer();

      const targetImg = imgRefs.current[targetIndex];
      const needsOpacityReset =
        targetImg &&
        (targetImg.classList.contains(underSlideClass) ||
          targetImg.classList.contains(activeSlideClass));

      if (needsOpacityReset && targetImg) {
        targetImg.classList.remove(underSlideClass, activeSlideClass, 'slide--transitioning');
        // Commit opacity: 0 on the incoming slide before starting its fade-in transition
        void targetImg.offsetWidth;
      }

      for (let i = 0; i < slideCount; i++) {
        const isTarget = i === targetIndex;
        const isUnder = i === prevIndex;
        const imgEl = imgRefs.current[i];
        if (imgEl) {
          imgEl.classList.toggle(underSlideClass, isUnder);
          imgEl.classList.toggle(activeSlideClass, isTarget);
          imgEl.classList.toggle('slide--transitioning', isTarget || isUnder);
        }

        const btnEl = indicatorBtnRefs.current[i];
        if (btnEl) {
          if (isTarget) {
            btnEl.setAttribute('aria-current', 'true');
          } else {
            btnEl.removeAttribute('aria-current');
          }
        }
      }

      // Crossfade: the incoming slide fades in over the outgoing one (GSAP opacity)
      const prevImg = imgRefs.current[prevIndex];
      gsap.killTweensOf(imgRefs.current.filter(Boolean));
      if (prevImg) gsap.set(prevImg, { clearProps: 'opacity' });
      if (targetImg) {
        if (skipNextFadeRef.current) {
          gsap.set(targetImg, { clearProps: 'opacity' });
        } else {
          gsap.fromTo(
            targetImg,
            { opacity: 0 },
            { opacity: 1, duration: d(DUR.slow), ease: EASE, clearProps: 'opacity' }
          );
        }
      }
      skipNextFadeRef.current = false;
      setCaptionsDom(targetIndex, true);
      setIndicatorsDom(targetIndex, true);

      transitionCleanupTimerRef.current = window.setTimeout(() => {
        transitionCleanupTimerRef.current = null;
        for (let i = 0; i < slideCount; i++) {
          const imgEl = imgRefs.current[i];
          if (!imgEl) continue;
          imgEl.classList.remove('slide--transitioning');
          if (i !== activeIndexRef.current) {
            imgEl.classList.remove(underSlideClass);
          }
        }
      }, 550);

      if (isSlideLoaded(targetIndex)) {
        markFrameMediaLoaded(containerRef.current);
      }

      onSlideActivatedRef.current?.(targetIndex);
    },
    [
      activeSlideClass,
      applyIndicatorSelectionDom,
      clearTransitionCleanupTimer,
      setCaptionsDom,
      setIndicatorsDom,
      isSlideLoaded,
      slideCount,
      underSlideClass,
    ]
  );

  const resetToFirstSlide = useCallback(() => {
    clearTransitionCleanupTimer();
    selectionEpochRef.current += 1;
    activeIndexRef.current = 0;
    desiredIndexRef.current = 0;
    for (let i = 0; i < slideCount; i++) {
      const isFirst = i === 0;
      const imgEl = imgRefs.current[i];
      if (imgEl) {
        imgEl.classList.remove(underSlideClass, 'slide--transitioning');
        imgEl.classList.toggle(activeSlideClass, isFirst);
        gsap.set(imgEl, { clearProps: 'opacity,transform' });
      }

      const btnEl = indicatorBtnRefs.current[i];
      if (btnEl) {
        if (isFirst) {
          btnEl.setAttribute('aria-current', 'true');
        } else {
          btnEl.removeAttribute('aria-current');
        }
      }
    }
    setCaptionsDom(0, false);
    setIndicatorsDom(0, false);
    if (isSlideLoaded(0)) {
      markFrameMediaLoaded(containerRef.current);
    }
    onSlideActivatedRef.current?.(0);
  }, [
    setCaptionsDom,
    setIndicatorsDom,
    activeSlideClass,
    clearTransitionCleanupTimer,
    isSlideLoaded,
    slideCount,
    underSlideClass,
  ]);

  const scheduleNextTick = useCallback(
    (useInitialStagger = false) => {
      clearSlideTimer();

      if (
        prefersReducedMotionRef.current ||
        !isActiveTabRef.current ||
        !isInViewRef.current ||
        !isTabVisibleRef.current ||
        isHoldingRef.current
      ) {
        return;
      }

      const delay = useInitialStagger
        ? SLIDESHOW_INTERVAL_MS + staggerOffsetMs
        : SLIDESHOW_INTERVAL_MS;

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (
          prefersReducedMotionRef.current ||
          !isActiveTabRef.current ||
          !isInViewRef.current ||
          !isTabVisibleRef.current ||
          isHoldingRef.current
        ) {
          return;
        }

        const desiredNext = (activeIndexRef.current + 1) % slideCount;
        // Requirement: Do not advance to a slide until its image has loaded; stay on current slide until it is ready
        if (isSlideLoaded(desiredNext)) {
          applySlideDomState(desiredNext);
          scheduleNextTick(false);
        } else {
          if (preloadGroup !== 'hero' && document.readyState === 'complete') {
            void prioritizeImage(imgRefs.current[desiredNext]);
          }
          // Stay on current slide until next slide is ready; check again in 500ms
          timerRef.current = window.setTimeout(() => {
            timerRef.current = null;
            scheduleNextTick(false);
          }, 500);
        }
      }, delay);
    },
    [applySlideDomState, clearSlideTimer, isSlideLoaded, preloadGroup, slideCount, staggerOffsetMs]
  );

  // Pause and reset to image 1 whenever isActiveTab becomes false; resume when it becomes true
  useEffect(() => {
    const wasActive = prevIsActiveTabRef.current;
    prevIsActiveTabRef.current = isActiveTab;
    isActiveTabRef.current = isActiveTab;

    if (!isActiveTab) {
      clearHoldTimer();
      clearSlideTimer();
      isHoldingRef.current = false;
      pointerStateRef.current.active = false;
      pointerStateRef.current.isHoldPaused = false;
      resetToFirstSlide();
    } else {
      if (!wasActive && preloadGroup !== 'hero') {
        void prioritizeImage(imgRefs.current[0]);
      }
      scheduleNextTick(true);
    }
  }, [
    clearHoldTimer,
    clearSlideTimer,
    isActiveTab,
    preloadGroup,
    resetToFirstSlide,
    scheduleNextTick,
  ]);

  const selectSlide = useCallback(
    (index: number, e?: React.MouseEvent<HTMLElement>) => {
      e?.stopPropagation();
      if (index < 0 || index >= slideCount) return;

      clearHoldTimer();
      clearSlideTimer();
      isHoldingRef.current = false;
      pointerStateRef.current.active = false;

      selectionEpochRef.current += 1;
      const epoch = selectionEpochRef.current;
      desiredIndexRef.current = index;
      applyIndicatorSelectionDom(index);
      onSlideActivatedRef.current?.(index);

      const targetImg = imgRefs.current[index];
      if (targetImg && !isSlideLoaded(index)) {
        void prioritizeImage(targetImg).then(() => {
          if (selectionEpochRef.current !== epoch) return;
          setSlideReady(index, targetImg);
          applySlideDomState(index);
          scheduleNextTick(false);
        });
      } else {
        if (targetImg) {
          void loadAndDecodeImage(targetImg);
        }
        setSlideReady(index, targetImg);
        applySlideDomState(index);
        scheduleNextTick(false);
      }
    },
    [
      applyIndicatorSelectionDom,
      applySlideDomState,
      clearHoldTimer,
      clearSlideTimer,
      isSlideLoaded,
      scheduleNextTick,
      setSlideReady,
      slideCount,
    ]
  );

  const advanceNextOnTap = useCallback(() => {
    const desiredNext = (desiredIndexRef.current + 1) % slideCount;
    selectSlide(desiredNext);
  }, [selectSlide, slideCount]);

  useEffect(() => {
    const containerEl = containerRef.current;
    if (!containerEl) return;

    containerEl.dataset.photoManaged = 'true';

    const firstImgEl = imgRefs.current[0];
    if (
      loadedSlidesRef.current[0] ||
      (firstImgEl &&
        firstImgEl.getAttribute('src') &&
        firstImgEl.complete &&
        firstImgEl.naturalWidth > 0)
    ) {
      markSlideLoadedAndDecoded(0, firstImgEl);
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    prefersReducedMotionRef.current = motionQuery.matches;

    if (eagerFirstSlide) {
      if (!prefersReducedMotionRef.current) {
        hasStartedOnceRef.current = true;
        scheduleNextTick(true);
      }
    }

    let inViewObserver: IntersectionObserver | null = null;

    if (typeof IntersectionObserver !== 'undefined') {
      // Requirement: Advance only while the slideshow is at least 30% visible (threshold: 0.3)
      inViewObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          const isAtLeast30PercentVisible = entry.intersectionRatio >= 0.3;
          isInViewRef.current = isAtLeast30PercentVisible;

          if (isAtLeast30PercentVisible) {
            if (
              preloadGroup !== 'hero' &&
              isActiveTabRef.current
            ) {
              void prioritizeImage(imgRefs.current[0]);
            }
            const isFirstStart = !hasStartedOnceRef.current;
            hasStartedOnceRef.current = true;
            scheduleNextTick(isFirstStart);
          } else {
            clearHoldTimer();
            isHoldingRef.current = false;
            pointerStateRef.current.active = false;
            clearSlideTimer();
          }
        },
        { threshold: [0, 0.3, 0.5, 1.0] }
      );
      inViewObserver.observe(containerEl);
    } else {
      isInViewRef.current = true;
      scheduleNextTick(true);
    }

    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotionRef.current = e.matches;
      if (e.matches) {
        clearSlideTimer();
      } else {
        scheduleNextTick(false);
      }
    };

    const handleVisibilityChange = () => {
      isTabVisibleRef.current = !document.hidden;
      if (isTabVisibleRef.current) {
        isHoldingRef.current = false;
        pointerStateRef.current.active = false;
        scheduleNextTick(false);
      } else {
        clearHoldTimer();
        isHoldingRef.current = false;
        pointerStateRef.current.active = false;
        clearSlideTimer();
      }
    };

    motionQuery.addEventListener('change', handleMotionChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearHoldTimer();
      clearSlideTimer();
      clearTransitionCleanupTimer();
      inViewObserver?.disconnect();
      motionQuery.removeEventListener('change', handleMotionChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    clearHoldTimer,
    clearSlideTimer,
    clearTransitionCleanupTimer,
    eagerFirstSlide,
    markSlideLoadedAndDecoded,
    preloadGroup,
    scheduleNextTick,
  ]);

  /* ------------------------------------------------------------------
   * Horizontal swipe with momentum: Draggable + InertiaPlugin (see the
   * useGSAP block below). The active photo follows the finger and reveals
   * its neighbour underneath; on release inertia carries it on and snaps
   * it out to the next/previous photo or back into place.
   * ------------------------------------------------------------------ */
  const dragRef = useRef<{ neighbour: number }>({ neighbour: -1 });
  const isDraggingRef = useRef(false);

  const clearInlineSlideStyles = useCallback((index: number) => {
    const imgEl = index >= 0 ? imgRefs.current[index] : null;
    if (!imgEl) return;
    gsap.set(imgEl, { clearProps: 'transform,opacity,visibility,zIndex' });
  }, []);

  const showNeighbourUnder = useCallback(
    (index: number) => {
      const drag = dragRef.current;
      if (drag.neighbour === index) return;
      if (drag.neighbour >= 0) clearInlineSlideStyles(drag.neighbour);
      drag.neighbour = -1;
      if (index < 0 || index === activeIndexRef.current || !isSlideLoaded(index)) return;
      const imgEl = imgRefs.current[index];
      if (!imgEl) return;
      gsap.set(imgEl, { opacity: 1, visibility: 'visible', zIndex: 1 });
      drag.neighbour = index;
    },
    [clearInlineSlideStyles, isSlideLoaded]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== undefined && e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-slideshow-ignore-tap]')) return;

      clearHoldTimer();
      isHoldingRef.current = false;

      pointerStateRef.current = {
        x: e.clientX,
        y: e.clientY,
        startTime: performance.now(),
        pointerId: e.pointerId,
        active: true,
        movedBeyondThreshold: false,
        isHoldPaused: false,
      };

      // Hold to pause: after 200ms with <10px movement, freeze on current slide and pause timer
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        const state = pointerStateRef.current;
        if (!state.active || state.movedBeyondThreshold) return;
        state.isHoldPaused = true;
        isHoldingRef.current = true;
        clearSlideTimer();
      }, HOLD_THRESHOLD_MS);
    },
    [clearHoldTimer, clearSlideTimer]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const state = pointerStateRef.current;
      if (!state.active || state.pointerId !== e.pointerId) return;

      const dist = Math.hypot(e.clientX - state.x, e.clientY - state.y);
      if (dist >= TAP_MAX_MOVEMENT_PX) {
        state.movedBeyondThreshold = true;
        clearHoldTimer();
        if (state.isHoldPaused || isHoldingRef.current) {
          state.isHoldPaused = false;
          isHoldingRef.current = false;
          scheduleNextTick(false);
        }
      }
    },
    [clearHoldTimer, scheduleNextTick]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const state = pointerStateRef.current;
      if (!state.active || state.pointerId !== e.pointerId) return;
      state.active = false;
      clearHoldTimer();
      if (isDraggingRef.current) return;

      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-slideshow-ignore-tap]')) {
        isHoldingRef.current = false;
        scheduleNextTick(false);
        return;
      }

      const dist = Math.hypot(e.clientX - state.x, e.clientY - state.y);
      const elapsed = performance.now() - state.startTime;
      const wasHold = state.isHoldPaused || elapsed >= HOLD_THRESHOLD_MS;
      const wasScroll = state.movedBeyondThreshold || dist >= TAP_MAX_MOVEMENT_PX;

      state.isHoldPaused = false;
      isHoldingRef.current = false;

      if (wasScroll) {
        if (timerRef.current === null) {
          scheduleNextTick(false);
        }
        return;
      }

      if (wasHold) {
        scheduleNextTick(false);
        return;
      }

      advanceNextOnTap();
    },
    [advanceNextOnTap, clearHoldTimer, scheduleNextTick]
  );

  const releasePointerAndResume = useCallback(() => {
    clearHoldTimer();
    // Draggable owns the gesture while a swipe is in progress
    if (isDraggingRef.current) return;
    const state = pointerStateRef.current;
    const neededResume = state.active || state.isHoldPaused || isHoldingRef.current;
    state.active = false;
    state.isHoldPaused = false;
    isHoldingRef.current = false;
    if (neededResume) {
      scheduleNextTick(false);
    }
  }, [clearHoldTimer, scheduleNextTick]);

  // Latest callbacks for the long-lived Draggable instance
  const swipeApiRef = useRef({
    selectSlide,
    isSlideLoaded,
    clearSlideTimer,
    clearTransitionCleanupTimer,
    scheduleNextTick,
    showNeighbourUnder,
    clearInlineSlideStyles,
  });
  swipeApiRef.current = {
    selectSlide,
    isSlideLoaded,
    clearSlideTimer,
    clearTransitionCleanupTimer,
    scheduleNextTick,
    showNeighbourUnder,
    clearInlineSlideStyles,
  };

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container || slideCount < 2) return;

      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        // Invisible proxy: Draggable tracks x + velocity on it, we mirror x onto the photo
        const proxy = document.createElement('div');
        let width = 1;
        let fromIndex = 0;
        let activeImg: HTMLImageElement | null = null;

        const next = () => (fromIndex + 1) % slideCount;
        const prev = () => (fromIndex - 1 + slideCount) % slideCount;

        const follow = (x: number) => {
          if (!activeImg) return;
          gsap.set(activeImg, { x });
          swipeApiRef.current.showNeighbourUnder(x < 0 ? next() : x > 0 ? prev() : -1);
        };

        const finish = (x: number) => {
          const api = swipeApiRef.current;
          if (Math.abs(x) >= width - 1) {
            const target = x < 0 ? next() : prev();
            skipNextFadeRef.current = true;
            api.selectSlide(target);
            api.clearInlineSlideStyles(fromIndex);
            api.clearInlineSlideStyles(target);
            dragRef.current.neighbour = -1;
          } else {
            api.clearInlineSlideStyles(fromIndex);
            api.showNeighbourUnder(-1);
            api.scheduleNextTick(false);
          }
          activeImg = null;
          isDraggingRef.current = false;
        };

        const [draggable] = Draggable.create(proxy, {
          trigger: container,
          type: 'x',
          inertia: true,
          lockAxis: true,
          allowNativeTouchScrolling: true,
          minimumMovement: 10,
          cursor: 'pointer',
          activeCursor: 'grabbing',
          onPress() {
            width = container.offsetWidth || 1;
            gsap.set(proxy, { x: 0 });
            this.update();
          },
          onDragStart() {
            const api = swipeApiRef.current;
            api.clearSlideTimer();
            api.clearTransitionCleanupTimer();
            isDraggingRef.current = true;
            fromIndex = activeIndexRef.current;
            activeImg = imgRefs.current[fromIndex];
          },
          onDrag() {
            follow(this.x);
          },
          // Snap the throw to the next photo, the previous one, or back to centre
          snap: {
            x: (endX: number) => {
              const api = swipeApiRef.current;
              if (endX < -width * 0.2 && api.isSlideLoaded(next())) return -width;
              if (endX > width * 0.2 && api.isSlideLoaded(prev())) return width;
              return 0;
            },
          },
          maxDuration: DUR.slow,
          minDuration: DUR.fast,
          onThrowUpdate() {
            follow(this.x);
          },
          onThrowComplete() {
            finish(this.x);
          },
          onDragEnd() {
            // No throw (e.g. inertia unavailable): settle immediately
            if (!this.tween || !this.tween.isActive()) finish(this.endX ?? this.x);
          },
        });

        return () => draggable.kill();
      });
    },
    { scope: containerRef, dependencies: [slideCount] }
  );

  const handleContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-slideshow-ignore-tap]')) return;
    e.preventDefault();
  }, []);

  return {
    containerRef,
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
    handlePointerCancel: releasePointerAndResume,
    handlePointerLeave: releasePointerAndResume,
    handleContextMenu,
  };
}

