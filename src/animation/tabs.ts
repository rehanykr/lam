/**
 * Sliding tab pill, restored from the original build (56b5db1): a CSS transition
 * (0.4s cubic-bezier(0.22, 1, 0.36, 1) on transform and width) toggled by the
 * pill's "--animated" class. The first position is set with no transition.
 */
export function movePill(pill: HTMLElement | null, button: HTMLElement | null, animate: boolean) {
  if (!pill || !button) return;
  const animatedClass = `${pill.classList[0]}--animated`;
  const x = button.offsetLeft;
  const width = button.offsetWidth;

  if (!animate) {
    pill.classList.remove(animatedClass);
    pill.style.width = `${width}px`;
    pill.style.transform = `translateX(${x}px) translateZ(0)`;
    // Force synchronous reflow so initial position commits before enabling transition
    void pill.offsetWidth;
    pill.classList.add(animatedClass);
  } else {
    pill.classList.add(animatedClass);
    pill.style.width = `${width}px`;
    pill.style.transform = `translateX(${x}px) translateZ(0)`;
  }
}
