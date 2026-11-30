import type { RouteLocationNormalized } from "vue-router";

/** One page of the way the user came, from the menu page they started at to the one they're on. */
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

export interface TrailVisit {
  key: string;
  fullPath: string;
  /** The page is a menu item itself: the trail starts anew there */
  isMenuPage: boolean;
  /** The menu page it belongs to, which starts a trail the user didn't walk (a link from elsewhere) */
  menuPath?: string;
}

/** How many pages the trail keeps after its menu page; the oldest give way first. */
const MAX_PAGES = 8;

/**
 * The trail after going to a page: a menu page starts it anew, a page already on it cuts it back there (the
 * user went back), any other page is added to its end. A page above the last ones (its path starts theirs,
 * a record's page left from one of its subpages) takes their place. A page met without a trail hangs under
 * its menu page.
 */
export function nextTrail(
  trail: TrailEntry[],
  visit: TrailVisit,
): TrailEntry[] {
  if (visit.isMenuPage) {
    return [{ key: visit.key, fullPath: visit.fullPath, menuPath: visit.key }];
  }

  const at = trail.findIndex((entry) => entry.key === visit.key);
  if (at >= 0) {
    return [...trail.slice(0, at), { ...trail[at], fullPath: visit.fullPath }];
  }

  const pathOf = (fullPath: string) => fullPath.split(/[?#]/)[0];
  const below = (entry: TrailEntry) =>
    !entry.menuPath &&
    pathOf(entry.fullPath).startsWith(`${pathOf(visit.fullPath)}/`);
  let kept = trail.length;
  while (kept > 0 && below(trail[kept - 1])) kept--;
  const walked = trail.slice(0, kept);

  const start =
    walked.length || !visit.menuPath
      ? walked
      : [
          {
            key: visit.menuPath,
            fullPath: visit.menuPath,
            menuPath: visit.menuPath,
          },
        ];
  const next = [...start, { key: visit.key, fullPath: visit.fullPath }];
  return next.length > MAX_PAGES + 1
    ? [next[0], ...next.slice(next.length - MAX_PAGES)]
    : next;
}

/**
 * One key per page whatever its tab: the route up to its first record with required params and their values
 * ("/franchisees/:id" with id=7, for /franchisees/7/profile and /franchisees/7/units alike), else its path.
 * Optional params (a tab in the path) don't count.
 */
export function pageKey(route: RouteLocationNormalized): string {
  const record = route.matched.find((matched) => /:\w/.test(matched.path));
  if (!record) return route.path;

  const required = [...record.path.matchAll(/:(\w+)(\([^)]*\))?([?*+])?/g)]
    .filter(([, , , modifier]) => modifier !== "?" && modifier !== "*")
    .map(([, name]) => `${name}=${String(route.params[name])}`);
  return `${record.path}#${required.join("&")}`;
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
