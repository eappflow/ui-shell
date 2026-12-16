import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scrollToCenter } from "../scrollToCenter";

function box(top: number, height: number): DOMRect {
  return { top, height } as DOMRect;
}

describe("scrollToCenter", () => {
  let container: HTMLElement;
  let item: HTMLElement;

  beforeEach(() => {
    container = document.createElement("div");
    container.style.overflowY = "auto";
    item = document.createElement("a");
    container.append(item);
    document.body.append(container);

    container.scrollTop = 100;
    container.scrollTo = vi.fn();
    container.getBoundingClientRect = () => box(50, 200);
    item.getBoundingClientRect = () => box(400, 20);
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
  });

  afterEach(() => container.remove());

  it("centres the item in its scrolling ancestor", () => {
    scrollToCenter(item);

    // 100 + (400 - 50) - (200 - 20) / 2
    expect(container.scrollTo).toHaveBeenCalledWith({
      top: 360,
      behavior: "smooth",
    });
  });

  it("jumps instead of animating when the user prefers reduced motion", () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });

    scrollToCenter(item);

    expect(container.scrollTo).toHaveBeenCalledWith({
      top: 360,
      behavior: "auto",
    });
  });

  it("does nothing without an item or a scrolling ancestor", () => {
    container.style.overflowY = "visible";

    expect(() => scrollToCenter(item)).not.toThrow();
    expect(() => scrollToCenter(null)).not.toThrow();
    expect(container.scrollTo).not.toHaveBeenCalled();
  });
});
