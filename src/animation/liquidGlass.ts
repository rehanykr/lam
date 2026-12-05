import { useEffect, type RefObject } from 'react';

/**
 * Liquid Glass (see .claude/skills/liquid-glass): frosted blur + edge refraction.
 *
 * Every glass element keeps a plain frosted look in CSS:
 *   backdrop-filter: blur(..) var(--lg-url,) brightness(..) saturate(..)
 * On Chromium (the only engine that supports url() filters in backdrop-filter)
 * attachLiquidGlass() builds an SVG displacement filter sized to the element and
 * sets --lg-url on it, adding the refraction. Safari and Firefox never get
 * --lg-url, so they keep the clean frosted blur. Touch devices (no fine pointer)
 * never get it either: it is a CPU-rendered filter and lags while scrolling. prefers-reduced-transparency
 * gets solid colours from CSS and no filter.
 *
 * The displacement map is the skill's inline SVG gradient map: neutral grey in
 * the middle (flat glass), red/green ramps at the rounded edges (refraction).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
let defsEl: SVGDefsElement | null = null;

export function supportsLiquidGlass(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-transparency: reduce)').matches) return false;
  // Phones and tablets keep the plain frosted blur: Chromium renders url() filters
  // inside backdrop-filter on the CPU every scroll frame, which lags on Android
  if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return false;
  const ua = navigator.userAgent;
  // iOS browsers are all WebKit (CriOS/EdgiOS do not contain "Chrome/")
  const isChromium =
    (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands?.some(
      (b) => b.brand === 'Chromium'
    ) ?? /Chrome\//.test(ua);
  return isChromium;
}

function ensureDefs(): SVGDefsElement {
  if (defsEl && defsEl.isConnected) return defsEl;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  defsEl = document.createElementNS(SVG_NS, 'defs');
  svg.appendChild(defsEl);
  document.body.appendChild(svg);
  return defsEl;
}

function displacementMapUri(width: number, height: number, radius: number): string {
  const blurStdDev = Math.max(5, Math.round(radius * 0.35));
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}'><defs><linearGradient id='gx' x1='0%' y1='0%' x2='100%' y2='0%'><stop offset='0%' stop-color='#000'/><stop offset='100%' stop-color='#f00'/></linearGradient><linearGradient id='gy' x1='0%' y1='0%' x2='0%' y2='100%'><stop offset='0%' stop-color='#000'/><stop offset='100%' stop-color='#0f0'/></linearGradient><filter id='b'><feGaussianBlur stdDeviation='${blurStdDev}'/></filter></defs><rect width='${width}' height='${height}' rx='${radius}' fill='url(#gx)' style='mix-blend-mode:screen'/><rect width='${width}' height='${height}' rx='${radius}' fill='url(#gy)' style='mix-blend-mode:screen'/><rect width='${width}' height='${height}' rx='${radius}' fill='#808080' filter='url(#b)'/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export interface LiquidGlassOptions {
  /** Unique filter id */
  id: string;
  /** Refraction strength; negative magnifies (Apple-style). Never animated. */
  scale?: number;
}

/** Add edge refraction to an element on Chromium. Returns a cleanup function. */
export function attachLiquidGlass(
  el: HTMLElement | null,
  { id, scale = -30 }: LiquidGlassOptions
): () => void {
  if (!el || !supportsLiquidGlass() || typeof ResizeObserver === 'undefined') return () => {};

  const defs = ensureDefs();
  defs.querySelector(`#${id}`)?.remove();
  const filter = document.createElementNS(SVG_NS, 'filter');
  filter.setAttribute('id', id);
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  filter.setAttribute('x', '0%');
  filter.setAttribute('y', '0%');
  filter.setAttribute('width', '100%');
  filter.setAttribute('height', '100%');
  const image = document.createElementNS(SVG_NS, 'feImage');
  image.setAttribute('result', 'dispMap');
  image.setAttribute('x', '0');
  image.setAttribute('y', '0');
  image.setAttribute('preserveAspectRatio', 'none');
  const disp = document.createElementNS(SVG_NS, 'feDisplacementMap');
  disp.setAttribute('in', 'SourceGraphic');
  disp.setAttribute('in2', 'dispMap');
  disp.setAttribute('scale', String(scale));
  disp.setAttribute('xChannelSelector', 'R');
  disp.setAttribute('yChannelSelector', 'G');
  filter.append(image, disp);
  defs.appendChild(filter);

  let lastKey = '';
  const update = () => {
    // Layout size (unaffected by GSAP transforms)
    const w = Math.round(el.offsetWidth);
    const h = Math.round(el.offsetHeight);
    if (!w || !h) return;
    const key = `${w}x${h}`;
    if (key === lastKey) return;
    lastKey = key;
    const radius = Math.round(h / 2);
    image.setAttribute('width', String(w));
    image.setAttribute('height', String(h));
    image.setAttribute('href', displacementMapUri(w, h, radius));
    el.style.setProperty('--lg-url', `url(#${id})`);
  };

  // Rebuild the map only once a resize settles (e.g. not every frame of a morph)
  let timer = 0;
  const ro = new ResizeObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(update, 150);
  });
  ro.observe(el);
  update();

  return () => {
    window.clearTimeout(timer);
    ro.disconnect();
    el.style.removeProperty('--lg-url');
    filter.remove();
  };
}

/** React hook: attach Liquid Glass to each ref'd element (ids must be unique). */
export function useLiquidGlass(
  targets: Array<[RefObject<HTMLElement | null>, LiquidGlassOptions]>
): void {
  useEffect(() => {
    const cleanups = targets.map(([ref, opts]) => attachLiquidGlass(ref.current, opts));
    return () => cleanups.forEach((fn) => fn());
    // Targets are static per component
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
