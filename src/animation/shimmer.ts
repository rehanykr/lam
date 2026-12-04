import { gsap, prefersReducedMotion } from './gsap';

/**
 * Loading shimmer for photo frames. The sweep is the host's ::before layer,
 * moved by a GSAP tween on the host's --shimmer-x custom property (the
 * pseudo-element itself only ever changes transform). One tween per host,
 * started while the frame is near the viewport and still loading, and killed
 * as soon as the photo is shown.
 */
const tweens = new WeakMap<HTMLElement, gsap.core.Tween>();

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
  gsap.set(host, { clearProps: '--shimmer-x' });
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
  const tween = gsap.fromTo(
    host,
    { '--shimmer-x': '-100%' },
    {
      '--shimmer-x': '100%',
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
