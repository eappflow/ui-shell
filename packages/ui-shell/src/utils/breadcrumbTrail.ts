import type { RouteLocationNormalized } from "vue-router";

type PageRoute = Pick<RouteLocationNormalized, "path" | "params" | "matched">;

/** One level of where the page is: its menu page, the pages above it, the page itself. */
export interface TrailEntry {
  /** The page whatever its tab or query, see `pageKey` */
  key: string;
  /** Where to go back to: the page as the user left it, its tab and filters included */
  fullPath: string;
  /** Set on a menu page: its menu item's path, which names it */
  menuPath?: string;
  /** What the page calls itself (useBreadcrumb) */
  label?: string;
  /** Its tab's title (usePageTitle), while it gave no label of its own */
  titleLabel?: string;
}

/** A page the user has been on, remembered to name it and lead back to it while it's above the current one. */
export interface VisitedPage {
  fullPath: string;
  /** Its path without the tab, the start of its subpages' paths ("/workflow/7") */
  basePath: string;
  label?: string;
  titleLabel?: string;
}

const PARAM = /:(\w+)(\([^)]*\))?([?*+])?/g;
const OPTIONAL_SEGMENT = /^:\w+(\([^)]*\))?[?*]$/;

/** The route record that makes the page: its first one with params, whatever tab is open below it. */
function pageRecord(route: PageRoute) {
  return route.matched.find((matched) => /:\w/.test(matched.path));
}

/**
 * One key per page whatever its tab: the route up to its first record with required params and their values
 * ("/franchisees/:id" with id=7, for /franchisees/7/profile and /franchisees/7/units alike), else its path.
 * Optional params (a tab in the path) don't count.
 */
export function pageKey(route: PageRoute): string {
  const record = pageRecord(route);
  if (!record) return route.path;

  const required = [...record.path.matchAll(PARAM)]
    .filter(([, , , modifier]) => modifier !== "?" && modifier !== "*")
    .map(([, name]) => `${name}=${String(route.params[name])}`);
  return `${record.path}#${required.join("&")}`;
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

/** The menu page a path belongs to: the menu path it is, or the longest one it starts with. */
export function menuPathOf(
  path: string,
  menuPaths: string[],
): string | undefined {
  return menuPaths
    .filter((menuPath) => path === menuPath || path.startsWith(`${menuPath}/`))
    .sort((a, b) => b.length - a.length)[0];
}

/**
 * The visited pages above the current one, top first: those whose base path the current path starts with,
 * below its menu page. Nothing else stays: a record reached from another of the same depth takes its place.
 */
export function pagesAbove(
  path: string,
  currentKey: string,
  menuPath: string | undefined,
  visited: ReadonlyMap<string, VisitedPage>,
): [string, VisitedPage][] {
  return [...visited]
    .filter(
      ([key, page]) =>
        key !== currentKey &&
        !!page.basePath &&
        path.startsWith(`${page.basePath}/`) &&
        (!menuPath || page.basePath.length > menuPath.length),
    )
    .sort(([, a], [, b]) => a.basePath.length - b.basePath.length);
}
