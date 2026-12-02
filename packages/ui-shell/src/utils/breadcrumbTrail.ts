import type { RouteLocationNormalized } from "vue-router";
import type { EafMenuItem, EafMenuModule } from "../types";

type PageRoute = Pick<RouteLocationNormalized, "path" | "params" | "matched">;

/** One named level of where the page is: its menu page, a page above it, the page itself. */
export interface TrailEntry {
  /** The page whatever its tab or query, see `pageKey` */
  key: string;
  /** Where to go back to: the page as the user left it, its tab and filters included */
  fullPath: string;
  /** Set on a menu page: its menu item, which names it, and the item's group */
  menu?: { group: EafMenuModule; item: EafMenuItem };
  /** What the page calls itself (useBreadcrumb), else its tab's title */
  label?: string;
  /** The page the user is on */
  isCurrent?: boolean;
}

/** A page the user has been on: where they left it, and where its subpages' paths start. */
export interface VisitedPage {
  key: string;
  fullPath: string;
  /** Its path without the tab ("/workflow/7") */
  basePath: string;
  /** What the page calls itself (useBreadcrumb) */
  label?: string;
  /** Its tab's title, for pages that give no label */
  title?: string;
}

const PARAM = /:(\w+)(\([^)]*\))?([?*+])?/g;
const OPTIONAL_SEGMENT = /^:\w+(\([^)]*\))?[?*]$/;

/** The route record that makes the page: its first one with params, whatever tab is open below it. */
function pageRecord(route: PageRoute) {
  return route.matched.find((matched) => /:\w/.test(matched.path));
}

/** The route the page is made by, e.g. "/franchisees/:id": a reused page component keeps it. */
export function pageRoutePath(route: PageRoute): string {
  return pageRecord(route)?.path ?? route.path;
}

/**
 * One key per page whatever its tab: the route up to its first record with required params and their values
 * ("/franchisees/:id" with id=7, for /franchisees/7/profile and /franchisees/7/units alike), else its path.
 * Optional params (a tab in the path) don't count.
 */
export function pageKey(route: PageRoute): string {
  const record = pageRecord(route);
  const required = record
    ? [...record.path.matchAll(PARAM)]
        .filter(([, , , modifier]) => modifier !== "?" && modifier !== "*")
        .map(([, name]) => `${name}=${String(route.params[name])}`)
    : [];
  return record && required.length
    ? `${record.path}#${required.join("&")}`
    : route.path;
}

/** The page's path without its tab: as many segments as its record has, optional params left out. */
export function basePathOf(route: PageRoute): string {
  const record = pageRecord(route);
  if (!record) return route.path;

  const depth = record.path
    .split("/")
    .filter((segment) => segment && !OPTIONAL_SEGMENT.test(segment)).length;
  const segments = route.path.split("/").filter(Boolean).slice(0, depth);
  return `/${segments.join("/")}`;
}

/** The path is the base path or one below it. */
function isWithin(path: string, base: string): boolean {
  return path === base || path.startsWith(`${base}/`);
}

/** The menu page a path belongs to: the menu path it is, or the longest one it starts with. */
export function menuPathOf(
  path: string,
  menuPaths: string[],
): string | undefined {
  return menuPaths
    .filter((menuPath) => isWithin(path, menuPath))
    .sort((a, b) => b.length - a.length)[0];
}

/**
 * The visited pages above the current one, top first: those whose base path the current path starts with,
 * below its menu page when the path is under it. Nothing else stays: a record reached from another of the
 * same depth takes its place.
 */
export function pagesAbove(
  path: string,
  currentKey: string,
  menuPath: string | undefined,
  visited: Iterable<VisitedPage>,
): VisitedPage[] {
  const underMenu = !!menuPath && isWithin(path, menuPath);
  return [...visited]
    .filter(
      (page) =>
        page.key !== currentKey &&
        path.startsWith(`${page.basePath}/`) &&
        (!underMenu || page.basePath.startsWith(`${menuPath}/`)),
    )
    .sort((a, b) => a.basePath.length - b.basePath.length);
}
