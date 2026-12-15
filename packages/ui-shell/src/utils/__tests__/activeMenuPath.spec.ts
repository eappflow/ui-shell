import { describe, expect, it } from "vitest";
import { activeMenuPath } from "../activeMenuPath";

describe("activeMenuPath", () => {
  const paths = ["/orders", "/orders/archive", "/customers"];

  it("prefers an exact match", () => {
    expect(activeMenuPath("/orders", paths)).toBe("/orders");
  });

  it("matches the list page of a record page", () => {
    expect(activeMenuPath("/customers/7", paths)).toBe("/customers");
  });

  it("picks the longest path the route is nested under", () => {
    expect(activeMenuPath("/orders/archive/3", paths)).toBe("/orders/archive");
  });

  it("does not match a path that only shares a prefix", () => {
    expect(activeMenuPath("/orders-old", paths)).toBeUndefined();
  });

  it("is undefined for a page off the menu", () => {
    expect(activeMenuPath("/settings", paths)).toBeUndefined();
  });
});
