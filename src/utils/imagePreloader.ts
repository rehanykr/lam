import { stopShimmer, syncShimmer } from '../animation/shimmer';

export type PostLoadPreloadGroup =
  | 'services'
  | 'materials'
  | 'how-we-work'
  | 'our-work'
  | 'locations'
  | 'rest';
export type SlideshowPreloadGroup = 'hero' | 'services' | 'our-work' | 'materials';

export interface ImageSourceConfig {
  src: string;
  webpSrcSet?: string;
  jpegSrcSet?: string;
  sizes?: string;
  onDecoded?: (imgEl: HTMLImageElement) => void;
  onError?: (imgEl: HTMLImageElement) => void;
}

export interface IframeSourceConfig {
  src: string;
  onLoaded?: (iframeEl: HTMLIFrameElement) => void;
  onError?: (iframeEl: HTMLIFrameElement) => void;
}

type QueuedEntry =
  | {
      kind: 'image';
      el: HTMLImageElement;
      group: PostLoadPreloadGroup;
      subPriority: number;
      order: number;
      sectionEl: Element | null;
    }
  | {
      kind: 'iframe';
      el: HTMLIFrameElement;
      group: PostLoadPreloadGroup;
      subPriority: number;
      order: number;
      sectionEl: Element | null;
    };

const GROUP_RANK: Record<PostLoadPreloadGroup, number> = {
  services: 0,
  materials: 1,
  'how-we-work': 2,
  'our-work': 3,
  rest: 4,
  locations: 5,
};

const DEFAULT_LOGO_SRC = '/images/lamdec-logo.webp';
const MAX_CONCURRENT = 4;
const IDLE_FALLBACK_TIMEOUT_MS = 150;
const IFRAME_LOAD_TIMEOUT_MS = 10000;
const PRELOAD_ROOT_MARGIN = '1000px 0px';

const registeredConfigs = new WeakMap<HTMLImageElement, ImageSourceConfig>();
const registeredIframeConfigs = new WeakMap<HTMLIFrameElement, IframeSourceConfig>();
const decodePromises = new WeakMap<HTMLImageElement, Promise<void>>();
const iframeLoadPromises = new WeakMap<HTMLIFrameElement, Promise<void>>();
const queuedSet = new WeakSet<HTMLElement>();
const unlockedSections = new WeakSet<Element>();
const observedSections = new WeakSet<Element>();

let sectionObserver: IntersectionObserver | null = null;
let pendingQueue: QueuedEntry[] = [];
const activeEntries = new Set<QueuedEntry>();
let nextOrder = 0;
let activeCount = 0;
let activeImageCount = 0;
let postLoadInitiated = false;
let postLoadStarted = false;
let pumpScheduled = false;
let logoPreloadUrl = DEFAULT_LOGO_SRC;
let logoPromise: Promise<void> | null = null;
let heroFirstSlidePromise: Promise<void> | null = null;
let heroChainPromise: Promise<void> | null = null;

function isSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

function getSectionForElement(el: HTMLElement): Element | null {
  return el.closest('section') ?? el;
}

function ensureSectionObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return null;
  }
  if (!sectionObserver) {
    sectionObserver = new IntersectionObserver(
      (entries) => {
        let unlockedAny = false;
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            unlockedSections.add(entry.target);
            sectionObserver?.unobserve(entry.target);
            unlockedAny = true;
          }
        }
        if (unlockedAny && postLoadStarted) {
          schedulePump();
        }
      },
      { rootMargin: PRELOAD_ROOT_MARGIN, threshold: 0 }
    );
  }
  return sectionObserver;
}

let skeletonObserver: IntersectionObserver | null = null;
const observedSkeletonHosts = new WeakSet<Element>();

function ensureSkeletonObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return null;
  }
  if (!skeletonObserver) {
    skeletonObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const host = entry.target as HTMLElement;
          if (
            host.dataset.photoLoaded === 'true' ||
            host.dataset.photoRevealed === 'true' ||
            host.dataset.photoSkeletonIdle === 'true'
          ) {
            delete host.dataset.photoInView;
            stopShimmer(host);
            skeletonObserver?.unobserve(host);
            continue;
          }
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            host.dataset.photoInView = 'true';
          } else {
            delete host.dataset.photoInView;
          }
          syncShimmer(host);
        }
      },
      { rootMargin: '250px 0px', threshold: 0 }
    );
  }
  return skeletonObserver;
}

function observeSkeletonHostForElement(el: HTMLElement): void {
  const host = el.closest<HTMLElement>('.photo-skeleton-host');
  if (!host || observedSkeletonHosts.has(host)) return;
  if (
    host.dataset.photoLoaded === 'true' ||
    host.dataset.photoRevealed === 'true' ||
    host.dataset.photoSkeletonIdle === 'true'
  ) {
    return;
  }
  observedSkeletonHosts.add(host);
  const observer = ensureSkeletonObserver();
  if (!observer) {
    host.dataset.photoInView = 'true';
    syncShimmer(host);
    return;
  }
  observer.observe(host);
}

function observeSectionForElement(el: HTMLElement): Element | null {
  observeSkeletonHostForElement(el);
  const sectionEl = getSectionForElement(el);
  if (!sectionEl) return null;
  if (unlockedSections.has(sectionEl)) return sectionEl;

  const observer = ensureSectionObserver();
  if (!observer) {
    unlockedSections.add(sectionEl);
    return sectionEl;
  }

  if (!observedSections.has(sectionEl)) {
    observedSections.add(sectionEl);
    observer.observe(sectionEl);
  }
  return sectionEl;
}

/**
 * Unlocks a section (e.g. when a user clicks a top-nav anchor link) so its media starts preloading immediately.
 */
export function unlockSectionForPreload(targetSelectorOrEl: string | Element | null): void {
  if (typeof document === 'undefined' || !targetSelectorOrEl) return;
  const el =
    typeof targetSelectorOrEl === 'string'
      ? document.querySelector(targetSelectorOrEl)
      : targetSelectorOrEl;
  if (!el) return;
  const sectionEl = el.closest('section') ?? el;
  unlockedSections.add(sectionEl);
  sectionObserver?.unobserve(sectionEl);
  if (postLoadStarted) {
    schedulePump();
  }
}

function isEntrySectionUnlocked(entry: QueuedEntry): boolean {
  if (!entry.sectionEl) return true;
  if (unlockedSections.has(entry.sectionEl)) return true;
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return true;
  }
  return false;
}

function isEntryHiddenTab(entry: QueuedEntry): boolean {
  return Boolean(entry.el.closest('[aria-hidden="true"]'));
}

function scheduleIdleTask(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const win = window as Window & {
    requestIdleCallback?: (
      callback: () => void,
      options?: { timeout: number }
    ) => number;
    cancelIdleCallback?: (handle: number) => void;
  };
  if (typeof win.requestIdleCallback === 'function') {
    const idleId = win.requestIdleCallback(() => cb(), {
      timeout: IDLE_FALLBACK_TIMEOUT_MS,
    });
    return () => {
      win.cancelIdleCallback?.(idleId);
    };
  }
  const timerId = window.setTimeout(cb, IDLE_FALLBACK_TIMEOUT_MS);
  return () => {
    window.clearTimeout(timerId);
  };
}

/**
 * Schedules a callback after two animation frames so any newly decoded image
 * or iframe has committed its opacity: 0 frame before transitioning to opacity: 1.
 */
export function runAfterNextFrame(cb: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    cb();
    return () => {};
  }
  let raf2 = 0;
  let cancelled = false;
  const raf1 = window.requestAnimationFrame(() => {
    if (cancelled) return;
    raf2 = window.requestAnimationFrame(() => {
      if (!cancelled) cb();
    });
  });
  return () => {
    cancelled = true;
    window.cancelAnimationFrame(raf1);
    if (raf2) window.cancelAnimationFrame(raf2);
  };
}

function hydrateImageElement(
  imgEl: HTMLImageElement,
  config?: ImageSourceConfig,
  highPriority = false
): void {
  if (!config || imgEl.dataset.fallbackApplied === 'true') return;
  if (imgEl.getAttribute('src')) return;

  const parent = imgEl.parentElement;
  if (parent && parent.tagName === 'PICTURE') {
    const webpSource = parent.querySelector<HTMLSourceElement>('source[type="image/webp"]');
    if (webpSource && config.webpSrcSet) {
      if (config.sizes) webpSource.sizes = config.sizes;
      webpSource.srcset = config.webpSrcSet;
    }
    const jpegSource = parent.querySelector<HTMLSourceElement>('source[type="image/jpeg"]');
    if (jpegSource && config.jpegSrcSet) {
      if (config.sizes) jpegSource.sizes = config.sizes;
      jpegSource.srcset = config.jpegSrcSet;
    }
  }

  imgEl.decoding = 'async';
  if (highPriority && 'fetchPriority' in imgEl) {
    (imgEl as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high';
  }
  if (config.sizes) imgEl.sizes = config.sizes;
  if (config.jpegSrcSet) imgEl.srcset = config.jpegSrcSet;
  imgEl.src = config.src;
}

/**
 * Preloads the official Lamdec logo with high priority so it completes alongside Hero slide 1.
 * Reuses the header DOM <img> when mounted to avoid duplicate Safari fetches/decodes.
 */
export function ensureLogoPreloaded(url = logoPreloadUrl): Promise<void> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve();
  }
  logoPreloadUrl = url;
  if (logoPromise) return logoPromise;

  const domLogoImg =
    typeof document !== 'undefined'
      ? document.querySelector<HTMLImageElement>('header .logo-slot-svg')
      : null;

  if (domLogoImg && domLogoImg.getAttribute('src')) {
    logoPromise = loadAndDecodeImage(domLogoImg, undefined, true).catch(() => {});
    return logoPromise;
  }

  logoPromise = new Promise<void>((resolve) => {
    const preloader = new Image();
    preloader.decoding = 'async';
    if ('fetchPriority' in preloader) {
      (preloader as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high';
    }
    const finish = () => {
      preloader.removeEventListener('load', finish);
      preloader.removeEventListener('error', finish);
      if (preloader.naturalWidth > 0 && typeof preloader.decode === 'function') {
        preloader.decode().catch(() => {}).finally(resolve);
      } else {
        resolve();
      }
    };
    preloader.addEventListener('load', finish, { once: true });
    preloader.addEventListener('error', finish, { once: true });
    preloader.src = url;
    if (preloader.complete) finish();
  }).catch(() => {});
  return logoPromise;
}

/**
 * Hydrates a deferred <picture>/<img> directly (CSS keeps it opacity: 0 until ready),
 * waits once for its network load, calls `img.decode()` once per HTMLImageElement, and invokes callbacks.
 * Idempotent per HTMLImageElement.
 */
export function loadAndDecodeImage(
  imgEl: HTMLImageElement,
  configOverride?: ImageSourceConfig,
  highPriority = false
): Promise<void> {
  if (configOverride) {
    registeredConfigs.set(imgEl, configOverride);
  }

  const existing = decodePromises.get(imgEl);
  if (existing) return existing;

  const promise = (async () => {
    const config = configOverride ?? registeredConfigs.get(imgEl);
    if (imgEl.dataset.fallbackApplied === 'true') {
      return;
    }

    if (!imgEl.getAttribute('src') && config) {
      hydrateImageElement(imgEl, config, highPriority);
    }

    if (!imgEl.complete) {
      await new Promise<void>((resolve) => {
        const finish = () => {
          imgEl.removeEventListener('load', finish);
          imgEl.removeEventListener('error', finish);
          resolve();
        };
        imgEl.addEventListener('load', finish, { once: true });
        imgEl.addEventListener('error', finish, { once: true });
      });
    }

    const latestConfig = registeredConfigs.get(imgEl) ?? config;

    if (imgEl.naturalWidth === 0) {
      latestConfig?.onError?.(imgEl);
      return;
    }

    if (typeof imgEl.decode === 'function') {
      await imgEl.decode().catch(() => {});
    }

    latestConfig?.onDecoded?.(imgEl);
  })();

  decodePromises.set(imgEl, promise);
  return promise;
}

/**
 * Hydrates a single map <iframe> (if deferred), waits for its load/error (or safety timeout),
 * and invokes onLoaded / onError callbacks. Idempotent per HTMLIFrameElement.
 */
export function loadIframeElement(
  iframeEl: HTMLIFrameElement,
  configOverride?: IframeSourceConfig
): Promise<void> {
  if (configOverride) {
    registeredIframeConfigs.set(iframeEl, configOverride);
  }

  const existing = iframeLoadPromises.get(iframeEl);
  if (existing) return existing;

  const config = configOverride ?? registeredIframeConfigs.get(iframeEl);

  const promise = (async () => {
    if (!config) return;

    const alreadyHadSrc = Boolean(iframeEl.getAttribute('src'));

    const loaded = await new Promise<boolean>((resolve) => {
      if (iframeEl.dataset.loaded === 'true') {
        resolve(true);
        return;
      }

      let settled = false;
      let timeoutId = 0;

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (timeoutId) window.clearTimeout(timeoutId);
        iframeEl.removeEventListener('load', onLoad);
        iframeEl.removeEventListener('error', onError);
        resolve(ok);
      };

      const onLoad = () => finish(true);
      const onError = () => finish(false);

      iframeEl.addEventListener('load', onLoad, { once: true });
      iframeEl.addEventListener('error', onError, { once: true });

      timeoutId = window.setTimeout(() => {
        finish(true);
      }, IFRAME_LOAD_TIMEOUT_MS);

      if (!alreadyHadSrc && config.src) {
        iframeEl.src = config.src;
      }
    });

    if (loaded) {
      config.onLoaded?.(iframeEl);
    } else {
      config.onError?.(iframeEl);
    }
  })();

  iframeLoadPromises.set(iframeEl, promise);
  return promise;
}

/**
 * Hero + Logo priority sequence:
 * - Logo + Hero Slide 1 load and decode with highest priority first.
 * - Hero Slides 2, 3, 4 load and decode in order immediately after.
 * - Background preloading of Services/Materials/Our Work/Maps waits until Hero finishes,
 *   and unlocks sections progressively as they approach the viewport.
 */
export function registerHeroImages(
  imgEls: (HTMLImageElement | null)[],
  configs: ImageSourceConfig[]
): () => void {
  for (let i = 0; i < imgEls.length; i++) {
    const img = imgEls[i];
    const cfg = configs[i];
    if (img && cfg) {
      registeredConfigs.set(img, cfg);
    }
  }

  const logoTask = ensureLogoPreloaded();
  const firstImg = imgEls[0];
  const firstConfig = configs[0];

  if (!firstImg || !firstConfig) {
    heroFirstSlidePromise = logoTask;
    heroChainPromise = logoTask;
    return () => {};
  }

  let cancelled = false;
  const firstPromise = loadAndDecodeImage(firstImg, firstConfig, true);
  heroFirstSlidePromise = firstPromise;

  const runHeroChain = async () => {
    await Promise.all([logoTask, firstPromise]);
    if (cancelled) return;

    const remainingTasks: Promise<void>[] = [];
    for (let i = 1; i < imgEls.length; i++) {
      const img = imgEls[i];
      const cfg = configs[i];
      if (img && cfg) {
        remainingTasks.push(loadAndDecodeImage(img, cfg, true));
      }
    }
    if (remainingTasks.length > 0) {
      await Promise.all(remainingTasks);
    }
  };

  heroChainPromise = runHeroChain();

  return () => {
    cancelled = true;
  };
}

/**
 * Registers a non-hero image for viewport-aware background preloading in top-to-bottom order:
 * Logo + Hero -> Services -> Materials -> How We Work -> Our Work -> Rest -> Maps (locations).
 */
export function registerPostLoadImage(
  imgEl: HTMLImageElement,
  group: PostLoadPreloadGroup,
  config: ImageSourceConfig,
  subPriority = 0
): () => void {
  registeredConfigs.set(imgEl, config);

  if (!queuedSet.has(imgEl) && !decodePromises.has(imgEl)) {
    queuedSet.add(imgEl);
    const sectionEl = observeSectionForElement(imgEl);
    pendingQueue.push({
      kind: 'image',
      el: imgEl,
      group,
      subPriority,
      order: nextOrder++,
      sectionEl,
    });
    sortQueue();
    if (postLoadStarted) {
      schedulePump();
    }
  }

  return () => {
    pendingQueue = pendingQueue.filter((entry) => entry.el !== imgEl);
    queuedSet.delete(imgEl);
  };
}

/**
 * Registers a map <iframe> for loading only when the Locations section nears the viewport
 * (or immediately on user click/tab switch) and after queued visible images finish.
 */
export function registerPostLoadIframe(
  iframeEl: HTMLIFrameElement,
  group: PostLoadPreloadGroup,
  config: IframeSourceConfig,
  subPriority = 0
): () => void {
  registeredIframeConfigs.set(iframeEl, config);

  if (!queuedSet.has(iframeEl) && !iframeLoadPromises.has(iframeEl)) {
    queuedSet.add(iframeEl);
    observeSkeletonHostForElement(iframeEl);
    const sectionEl = observeSectionForElement(iframeEl);
    pendingQueue.push({
      kind: 'iframe',
      el: iframeEl,
      group,
      subPriority,
      order: nextOrder++,
      sectionEl,
    });
    sortQueue();
    if (postLoadStarted) {
      schedulePump();
    }
  }

  return () => {
    pendingQueue = pendingQueue.filter((entry) => entry.el !== iframeEl);
    queuedSet.delete(iframeEl);
  };
}

/**
 * Immediately loads & decodes a specific image on user interaction (e.g. tab switch or manual slide click)
 * without waiting for its turn in the batch queue.
 */
export function prioritizeImage(imgEl: HTMLImageElement | null): Promise<void> {
  if (!imgEl) return Promise.resolve();
  pendingQueue = pendingQueue.filter((entry) => entry.el !== imgEl);
  return loadAndDecodeImage(imgEl, undefined, true);
}

/**
 * Immediately hydrates and loads a specific map iframe on explicit user interaction (e.g. clicking a location tab).
 */
export function prioritizeIframe(iframeEl: HTMLIFrameElement | null): Promise<void> {
  if (!iframeEl) return Promise.resolve();
  pendingQueue = pendingQueue.filter((entry) => entry.el !== iframeEl);
  return loadIframeElement(iframeEl);
}

function sortQueue(): void {
  pendingQueue.sort((a, b) => {
    const rankDiff = GROUP_RANK[a.group] - GROUP_RANK[b.group];
    if (rankDiff !== 0) return rankDiff;
    const subDiff = a.subPriority - b.subPriority;
    if (subDiff !== 0) return subDiff;
    return a.order - b.order;
  });
}

function collectRemainingDocumentImages(): void {
  if (typeof document === 'undefined') return;
  const allImgs = document.querySelectorAll<HTMLImageElement>('img');
  allImgs.forEach((imgEl) => {
    if (registeredConfigs.has(imgEl) || decodePromises.has(imgEl) || queuedSet.has(imgEl)) {
      return;
    }
    queuedSet.add(imgEl);
    const sectionEl = observeSectionForElement(imgEl);
    pendingQueue.push({
      kind: 'image',
      el: imgEl,
      group: 'rest',
      subPriority: 10,
      order: nextOrder++,
      sectionEl,
    });
  });
  sortQueue();
}

function getMinActiveImageGroupRank(): number {
  let minRank = Infinity;
  activeEntries.forEach((entry) => {
    if (entry.kind === 'image') {
      const rank = GROUP_RANK[entry.group];
      if (rank < minRank) minRank = rank;
    }
  });
  return minRank;
}

function hasUnlockedVisibleImagesQueuedOrActive(): boolean {
  for (const active of activeEntries) {
    if (active.kind === 'image' && !isEntryHiddenTab(active)) {
      return true;
    }
  }
  for (const queued of pendingQueue) {
    if (queued.kind === 'image' && isEntrySectionUnlocked(queued) && !isEntryHiddenTab(queued)) {
      return true;
    }
  }
  return false;
}

function findNextEligibleIndex(): number {
  const saveData = isSaveDataEnabled();
  const visibleBusy = hasUnlockedVisibleImagesQueuedOrActive();
  const minActiveRank = activeImageCount > 0 ? getMinActiveImageGroupRank() : Infinity;

  for (let i = 0; i < pendingQueue.length; i++) {
    const candidate = pendingQueue[i];
    if (!isEntrySectionUnlocked(candidate)) continue;

    const hiddenTab = isEntryHiddenTab(candidate);
    if (hiddenTab && (saveData || visibleBusy)) {
      continue;
    }

    if (candidate.kind === 'iframe') {
      const hasUnlockedQueuedImages = pendingQueue.some(
        (e) =>
          e.kind === 'image' &&
          isEntrySectionUnlocked(e) &&
          (!isEntryHiddenTab(e) || (!saveData && !visibleBusy))
      );
      if (hasUnlockedQueuedImages || activeImageCount > 0 || activeCount > 0) {
        continue;
      }
      // Prefer loading the active map first; secondary hidden map loads right after
      if (hiddenTab && saveData) continue;
    } else if (activeImageCount > 0 && GROUP_RANK[candidate.group] > minActiveRank) {
      continue;
    }

    return i;
  }

  return -1;
}

function pump(): void {
  while (activeCount < MAX_CONCURRENT && pendingQueue.length > 0) {
    const nextIdx = findNextEligibleIndex();
    if (nextIdx === -1) break;

    const [entry] = pendingQueue.splice(nextIdx, 1);
    if (!entry) break;
    activeEntries.add(entry);
    activeCount++;
    if (entry.kind === 'image') {
      activeImageCount++;
    }

    const task =
      entry.kind === 'iframe'
        ? loadIframeElement(entry.el)
        : loadAndDecodeImage(entry.el);

    task.finally(() => {
      activeEntries.delete(entry);
      activeCount--;
      if (entry.kind === 'image') {
        activeImageCount--;
      }
      schedulePump();
    });
  }
}

function schedulePump(): void {
  if (!postLoadStarted || pumpScheduled) return;
  if (activeCount >= MAX_CONCURRENT || pendingQueue.length === 0) return;

  pumpScheduled = true;
  scheduleIdleTask(() => {
    pumpScheduled = false;
    pump();
  });
}

async function beginPostLoadPreloading(): Promise<void> {
  if (postLoadInitiated || postLoadStarted) return;
  postLoadInitiated = true;

  try {
    await ensureLogoPreloaded();
  } catch {
    // Proceed even if logo check fails
  }

  if (heroChainPromise) {
    try {
      await heroChainPromise;
    } catch {
      // Proceed even if Hero image chain encountered an error
    }
  } else if (heroFirstSlidePromise) {
    try {
      await heroFirstSlidePromise;
    } catch {
      // Proceed even if initial Hero image encountered an error
    }
  }

  postLoadStarted = true;
  collectRemainingDocumentImages();
  sortQueue();
  pump();
}

/**
 * Waits for Logo + entire Hero image slideshow to finish first, then loads remaining
 * sections in top-to-bottom order as they approach the viewport, with Google Maps strictly last.
 */
export function initPostLoadImagePreloader(): () => void {
  if (typeof window === 'undefined') return () => {};

  if (typeof document !== 'undefined') {
    document.querySelectorAll<HTMLElement>('.photo-skeleton-host').forEach((host) => {
      observeSkeletonHostForElement(host);
    });
  }

  const priorityBarrier = Promise.all([
    ensureLogoPreloaded().catch(() => {}),
    (heroChainPromise ?? heroFirstSlidePromise ?? Promise.resolve()).catch(() => {}),
  ]);

  let cancelled = false;
  let cancelIdle: (() => void) | null = null;
  void priorityBarrier.then(() => {
    if (cancelled) return;
    cancelIdle = scheduleIdleTask(() => {
      if (!cancelled) {
        void beginPostLoadPreloading();
      }
    });
  });

  return () => {
    cancelled = true;
    cancelIdle?.();
  };
}
