function scrollParent(element: HTMLElement): HTMLElement | undefined {
  for (
    let parent = element.parentElement;
    parent;
    parent = parent.parentElement
  ) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent;
  }
}

// Scrolls only the nearest scrolling ancestor: scrollIntoView would move the page too
export function scrollToCenter(item: HTMLElement | null | undefined): void {
  const container = item && scrollParent(item);
  if (!item || !container) return;

  const itemBox = item.getBoundingClientRect();
  const containerBox = container.getBoundingClientRect();
  const top =
    container.scrollTop +
    itemBox.top -
    containerBox.top -
    (containerBox.height - itemBox.height) / 2;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  container.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
}
