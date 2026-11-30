import { describe, expect, it } from "vitest";
import type { RouteLocationNormalized } from "vue-router";
import {
  basePathOf,
  menuPathOf,
  pageKey,
  pagesAbove,
  type VisitedPage,
} from "../breadcrumbTrail";

const route = (path: string, paths: string[], params: Record<string, string>) =>
  ({
    path,
    params,
    matched: paths.map((recordPath) => ({ path: recordPath })),
  }) as unknown as RouteLocationNormalized;

describe("pageKey", () => {
  it("is the path of a page with no required params", () => {
    const paths = ["/", "/dashboards/:id?"];
    expect(pageKey(route("/dashboards/a", paths, { id: "a" }))).toBe(
      "/dashboards/a",
    );
  });

  it("is one page whatever its tab", () => {
    const profile = route(
      "/franchisees/7/profile",
      ["/", "/franchisees/:id", "/franchisees/:id/profile"],
      { id: "7" },
    );
    const units = route(
      "/franchisees/7/units",
      ["/", "/franchisees/:id", "/franchisees/:id/units"],
      { id: "7" },
    );
    expect(pageKey(profile)).toBe(pageKey(units));
  });

  it("leaves an optional tab out", () => {
    const paths = ["/", "/persons/:id/:tab(settings)?"];
    expect(pageKey(route("/persons/3", paths, { id: "3" }))).toBe(
      pageKey(
        route("/persons/3/settings", paths, { id: "3", tab: "settings" }),
      ),
    );
  });

  it("tells records apart", () => {
    expect(pageKey(route("/units/1", ["/units/:id"], { id: "1" }))).not.toBe(
      pageKey(route("/units/2", ["/units/:id"], { id: "2" })),
    );
  });
});

describe("basePathOf", () => {
  it("is the page's path without its tab", () => {
    expect(
      basePathOf(
        route(
          "/franchisees/7/units",
          ["/", "/franchisees/:id", "/franchisees/:id/units"],
          {
            id: "7",
          },
        ),
      ),
    ).toBe("/franchisees/7");
    expect(
      basePathOf(
        route("/persons/3/settings", ["/", "/persons/:id/:tab(settings)?"], {
          id: "3",
          tab: "settings",
        }),
      ),
    ).toBe("/persons/3");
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

describe("pagesAbove", () => {
  const page = (key: string, basePath: string): VisitedPage => ({
    key,
    fullPath: basePath,
    basePath,
  });
  const visited = [
    page("/workflow", "/workflow"),
    page("workflow-7", "/workflow/7"),
    page("shareholder-5", "/shareholders/5"),
    page("version-1", "/workflow/7/versions/1"),
    page("report-5", "/reports/5"),
  ];
  const keys = (path: string, key: string, menuPath?: string) =>
    pagesAbove(path, key, menuPath, visited).map((above) => above.key);

  it("keeps the visited pages the path starts with, below its menu page", () => {
    expect(keys("/workflow/7/versions/1", "version-1", "/workflow")).toEqual([
      "workflow-7",
    ]);
  });

  it("drops a record of the same depth", () => {
    expect(keys("/legal-entities/3", "company-3", "/legal-entities")).toEqual(
      [],
    );
  });

  it("drops the pages below the one the user went up to", () => {
    expect(keys("/workflow/7", "workflow-7", "/workflow")).toEqual([]);
  });

  it("keeps the pages above a route hung under another menu page", () => {
    expect(keys("/reports/5/details", "details-5", "/dashboards/x")).toEqual([
      "report-5",
    ]);
  });
});
