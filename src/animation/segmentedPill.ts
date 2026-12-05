/**
 * Places a segmented control's pill under the selected tab with transform only:
 * translateX to the button, scaleX if its width differs from the pill's base width.
 * The slide itself is a CSS transition (index.css), so nothing runs per frame.
 * Pass animate=false on mount/resize: the position commits with no transition.
 */
export function placePill(
  pill: HTMLElement,
  target: HTMLElement,
  base: HTMLElement,
  animate: boolean
): void {
  const baseWidth = base.offsetWidth;
  if (!baseWidth) return;
  const scale = target.offsetWidth / baseWidth;
  const transform = `translateX(${target.offsetLeft}px)${
    Math.abs(scale - 1) > 0.001 ? ` scaleX(${scale})` : ''
  }`;

  if (animate) {
    pill.style.transform = transform;
    return;
  }
  pill.style.transition = 'none';
  pill.style.width = `${baseWidth}px`;
  pill.style.transform = transform;
  void pill.offsetWidth; // commit before the transition comes back
  pill.style.transition = '';
}
