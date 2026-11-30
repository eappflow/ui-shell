import { describe, expect, it } from "vitest";
import type { RouteLocationNormalized } from "vue-router";
import {
  menuPathOf,
  nextTrail,
  pageKey,
  type TrailEntry,
} from "../breadcrumbTrail";

const menu = (path: string) => ({
  key: path,
  fullPath: path,
  isMenuPage: true,
});
const page = (key: string, fullPath = key, menuPath?: string) => ({
  key,
  fullPath,
  isMenuPage: false,
  menuPath,
});

function walk(...visits: Parameters<typeof nextTrail>[1][]): TrailEntry[] {
  return visits.reduce<TrailEntry[]>(nextTrail, []);
}

describe("nextTrail", () => {
  it("starts anew at a menu page", () => {
    const trail = walk(menu("/units"), page("unit-1"), menu("/territories"));
    expect(trail.map((entry) => entry.key)).toEqual(["/territories"]);
  });

  it("adds the pages the user goes through", () => {
    const trail = walk(menu("/units"), page("unit-1"), page("franchisee-7"));
    expect(trail.map((entry) => entry.key)).toEqual([
      "/units",
      "unit-1",
      "franchisee-7",
    ]);
  });

  it("cuts back to a page the user returns to, keeping where it is now", () => {
    const trail = walk(
      menu("/units"),
      page("unit-1", "/units/1"),
      page("franchisee-7"),
      page("unit-1", "/units/1/documents"),
    );
    expect(trail.map((entry) => entry.key)).toEqual(["/units", "unit-1"]);
    expect(trail[1].fullPath).toBe("/units/1/documents");
  });

  it("puts a page above the last one in its place", () => {
    const trail = walk(
      menu("/workflow"),
      page("version-1", "/workflow/7/versions/1"),
      page("workflow-7", "/workflow/7"),
    );
    expect(trail.map((entry) => entry.key)).toEqual([
      "/workflow",
      "workflow-7",
    ]);
  });

  it("hangs a page reached from a link under its menu page", () => {
    const trail = walk(page("unit-1", "/units/1", "/units"));
    expect(trail.map((entry) => entry.key)).toEqual(["/units", "unit-1"]);
  });

  it("keeps the menu page and the latest pages of a long way", () => {
    const pages = Array.from({ length: 12 }, (_, index) => page(`p${index}`));
    const trail = walk(menu("/units"), ...pages);
    expect(trail).toHaveLength(9);
    expect(trail[0].key).toBe("/units");
    expect(trail.at(-1)?.key).toBe("p11");
  });
});

describe("pageKey", () => {
  const route = (paths: string[], params: Record<string, string>) =>
    ({
      path: "/whatever",
      params,
      matched: paths.map((path) => ({ path })),
    }) as unknown as RouteLocationNormalized;

  it("is one page whatever its tab", () => {
    const profile = route(
      ["/", "/franchisees/:id", "/franchisees/:id/profile"],
      { id: "7" },
    );
    const units = route(["/", "/franchisees/:id", "/franchisees/:id/units"], {
      id: "7",
    });
    expect(pageKey(profile)).toBe(pageKey(units));
  });

  it("leaves an optional tab out", () => {
    const overview = route(["/", "/persons/:id/:tab(settings)?"], { id: "3" });
    const settings = route(["/", "/persons/:id/:tab(settings)?"], {
      id: "3",
      tab: "settings",
    });
    expect(pageKey(overview)).toBe(pageKey(settings));
  });

  it("tells records apart", () => {
    expect(pageKey(route(["/units/:id"], { id: "1" }))).not.toBe(
      pageKey(route(["/units/:id"], { id: "2" })),
    );
  });
});

describe("menuPathOf", () => {
  it("finds the menu page a path belongs to", () => {
    expect(
      menuPathOf("/units/1/documents", ["/units", "/unit-definitions"]),
    ).toBe("/units");
    expect(
      menuPathOf("/unit-definitions", ["/units", "/unit-definitions"]),
    ).toBe("/unit-definitions");
    expect(menuPathOf("/elsewhere", ["/units"])).toBeUndefined();
  });
});
