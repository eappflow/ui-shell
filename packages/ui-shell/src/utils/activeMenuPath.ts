/** The menu path that best describes `routePath`: an exact match, else the longest path it is nested under. */
export function activeMenuPath(
  routePath: string,
  menuPaths: string[],
): string | undefined {
  if (menuPaths.includes(routePath)) return routePath;
  return menuPaths.reduce<string | undefined>(
    (best, p) =>
      routePath.startsWith(p + "/") && (!best || p.length > best.length)
        ? p
        : best,
    undefined,
  );
}
