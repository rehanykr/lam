import { gsap, REVEAL_Y } from '../animation/gsap';
import { stopShimmer } from '../animation/shimmer';

export function isReducedMotionPreferred(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

interface FrameLoadEntry {
  loaded: boolean;
  listeners: Set<() => void>;
}

const frameLoadRegistry = new WeakMap<HTMLElement, FrameLoadEntry>();
const skeletonIdleTimers = new WeakMap<HTMLElement, number>();

function getOrCreateLoadEntry(frameEl: HTMLElement): FrameLoadEntry {
  let entry = frameLoadRegistry.get(frameEl);
  if (!entry) {
    entry = {
      loaded: frameEl.dataset.photoMediaReady === 'true',
      listeners: new Set(),
    };
    frameLoadRegistry.set(frameEl, entry);
  }
  return entry;
}

export function isFrameMediaLoaded(frameEl: HTMLElement | null): boolean {
  if (!frameEl) return false;
  if (frameEl.dataset.photoMediaReady === 'true') return true;
  return Boolean(frameLoadRegistry.get(frameEl)?.loaded);
}

export function markFrameMediaLoaded(frameEl: HTMLElement | null): void {
  if (!frameEl) return;
  const entry = getOrCreateLoadEntry(frameEl);
  frameEl.dataset.photoMediaReady = 'true';
  if (entry.loaded) return;
  entry.loaded = true;

  const callbacks = Array.from(entry.listeners);
  entry.listeners.clear();
  for (const cb of callbacks) {
    cb();
  }
}

export function resetFrameMediaLoaded(frameEl: HTMLElement | null): void {
  if (!frameEl) return;
  delete frameEl.dataset.photoMediaReady;
  const entry = frameLoadRegistry.get(frameEl);
  if (entry) {
    entry.loaded = false;
  }
}

export function whenFrameMediaLoaded(
  frameEl: HTMLElement | null,
  cb: () => void
): () => void {
  if (!frameEl) return () => {};
  if (isFrameMediaLoaded(frameEl)) {
    cb();
    return () => {};
  }
  const entry = getOrCreateLoadEntry(frameEl);
  entry.listeners.add(cb);
  return () => {
    entry.listeners.delete(cb);
  };
}

export function completeSkeletonHandoff(targetEl: HTMLElement | null): void {
  if (!targetEl) return;
  const hostEl = targetEl.matches('.photo-skeleton-host')
    ? targetEl
    : targetEl.querySelector<HTMLElement>('.photo-skeleton-host');
  if (!hostEl) return;

  hostEl.dataset.photoRevealed = 'true';
  hostEl.dataset.photoLoaded = 'true';
  stopShimmer(hostEl);

  if (hostEl.dataset.photoSkeletonIdle === 'true') return;

  const existingTimer = skeletonIdleTimers.get(hostEl);
  if (existingTimer !== undefined) {
    window.clearTimeout(existingTimer);
  }

  const timerId = window.setTimeout(() => {
    skeletonIdleTimers.delete(hostEl);
    if (hostEl.isConnected && hostEl.dataset.photoRevealed === 'true') {
      hostEl.dataset.photoSkeletonIdle = 'true';
    }
  }, 350);
  skeletonIdleTimers.set(hostEl, timerId);
}

export function setPhotoRevealInitialState(targetEl: HTMLElement): void {
  if (isReducedMotionPreferred()) {
    gsap.set(targetEl, { opacity: 0, clearProps: 'transform,willChange' });
  } else {
    gsap.set(targetEl, {
      opacity: 0,
      y: REVEAL_Y,
      scale: 1.015,
      force3D: true,
    });
  }
}
