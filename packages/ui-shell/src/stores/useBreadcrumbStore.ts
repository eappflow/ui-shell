import { defineStore } from "pinia";
import { computed, reactive, ref, watchEffect } from "vue";
import type { RouteLocationNormalized } from "vue-router";
import type { EafMenuItem, EafMenuModule } from "../types";
import {
  basePathOf,
  menuPathOf,
  pageKey,
  pagesAbove,
  type TrailEntry,
  type VisitedPage,
} from "../utils/breadcrumbTrail";
import { useEafNavigationStore } from "./useEafNavigationStore";
import { useLayoutStore } from "./useLayoutStore";

/**
 * Where the page is, for the header's breadcrumb: its menu page, the pages above it by path and the page
 * itself, each leading back to where it was left. Levels are fixed: moving to another record of the same
 * depth replaces it. The shell follows the router (`visit`); a page names itself with useBreadcrumb.
 */
export const useBreadcrumbStore = defineStore("eaf-breadcrumb", () => {
  const navigation = useEafNavigationStore();
  const layout = useLayoutStore();

  const visited = reactive(new Map<string, VisitedPage>());
  /** Where each path was left, its query included: a menu page leads back there */
  const leftAt = reactive(new Map<string, string>());
  const current = ref<{ key: string; path: string; parent?: string }>();

  const menuEntries = computed(() =>
    navigation.menuModules.flatMap((group) =>
      group.items.map((item) => ({ group, item })),
    ),
  );

  function visit(route: RouteLocationNormalized): void {
    const key = pageKey(route);
    visited.set(key, {
      ...visited.get(key),
      fullPath: route.fullPath,
      basePath: basePathOf(route),
    });
    leftAt.set(route.path, route.fullPath);
    current.value = {
      key,
      path: route.path,
      parent: route.meta.breadcrumbParent,
    };
  }

  // Worked out from the menu as it is now: on a fresh load the router gets there before the menu does.
  const location = computed(() => {
    if (!current.value) return undefined;
    const menuPaths = menuEntries.value.map(({ item }) => item.path);
    const isMenuPage = menuPaths.includes(current.value.path);
    const menuPath = isMenuPage
      ? current.value.path
      : (current.value.parent ?? menuPathOf(current.value.path, menuPaths));
    return { ...current.value, isMenuPage, menuPath };
  });

  const trail = computed<TrailEntry[]>(() => {
    if (!location.value) return [];
    const { key, path, menuPath, isMenuPage } = location.value;

    const menu: TrailEntry[] = menuPath
      ? [
          {
            key: menuPath,
            fullPath: leftAt.get(menuPath) ?? menuPath,
            menuPath,
          },
        ]
      : [];
    if (isMenuPage) return menu;

    const pages = [
      ...pagesAbove(path, key, menuPath, visited),
      [key, visited.get(key)] as const,
    ];
    return [
      ...menu,
      ...pages.map(([pageKey, page]) => ({
        key: pageKey,
        fullPath: page?.fullPath ?? path,
        label: page?.label,
        titleLabel: page?.titleLabel,
      })),
    ];
  });

  /** Names the page with this key, here and wherever it shows up above another page later. */
  function setLabel(key: string, label: string): void {
    const page = visited.get(key);
    if (page) page.label = label;
    // Named before the router finished going there: `visit` fills in the rest
    else visited.set(key, { fullPath: "", basePath: "", label });
  }

  /** The menu item a trail starts at, and its group. */
  function menuItemOf(
    path: string,
  ): { group: EafMenuModule; item: EafMenuItem } | undefined {
    return menuEntries.value.find(({ item }) => item.path === path);
  }

  // A page that gives no label of its own is named by its tab's title, kept once the user leaves it.
  // After rendering, so the title is the new page's, not the one it replaced.
  watchEffect(
    () => {
      if (!location.value || location.value.isMenuPage) return;
      const page = visited.get(location.value.key);
      const title = layout.pageTitles.at(-1)?.();
      if (page && title) page.titleLabel = title;
    },
    { flush: "post" },
  );

  return { trail, visit, setLabel, menuItemOf };
});
