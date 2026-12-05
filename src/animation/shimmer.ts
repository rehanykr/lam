import { gsap, prefersReducedMotion } from './gsap';

/**
 * Loading shimmer for photo frames. The sweep is a real <span class="photo-shimmer">
 * added to the host while it loads, moved by a GSAP xPercent tween (transform
 * only, no style recalculation of the host). One sweep per host, started while
 * the frame is near the viewport and still loading, removed as soon as the photo
 * is shown.
 */
const tweens = new WeakMap<HTMLElement, gsap.core.Tween>();
const sweeps = new WeakMap<HTMLElement, HTMLElement>();

function isDone(host: HTMLElement): boolean {
  const ds = host.dataset;
  return (
    !host.isConnected ||
    ds.photoLoaded === 'true' ||
    ds.photoRevealed === 'true' ||
    ds.photoSkeletonIdle === 'true'
  );
}

export function stopShimmer(host: HTMLElement | null): void {
  if (!host) return;
  const tween = tweens.get(host);
  if (!tween) return;
  tween.kill();
  tweens.delete(host);
  sweeps.get(host)?.remove();
  sweeps.delete(host);
}

/** Start or stop the host's shimmer to match its loading / in-view state. */
export function syncShimmer(host: HTMLElement | null): void {
  if (!host) return;
  const shouldRun =
    host.dataset.photoInView === 'true' && !isDone(host) && !prefersReducedMotion();
  if (!shouldRun) {
    stopShimmer(host);
    return;
  }
  if (tweens.has(host)) return;
  const sweep = document.createElement('span');
  sweep.className = 'photo-shimmer';
  sweep.setAttribute('aria-hidden', 'true');
  host.prepend(sweep);
  sweeps.set(host, sweep);
  const tween = gsap.fromTo(
    sweep,
    { xPercent: -100 },
    {
      xPercent: 100,
      force3D: true,
      duration: 1.5,
      ease: 'sine.inOut',
      repeat: -1,
      onRepeat: () => {
        if (isDone(host)) stopShimmer(host);
      },
    }
  );
  tweens.set(host, tween);
}
