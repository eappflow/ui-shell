import { defineStore } from "pinia";
import { computed, reactive, ref, watch, watchEffect } from "vue";
import type { RouteLocationNormalized } from "vue-router";
import {
  basePathOf,
  menuPathOf,
  pageKey,
  pagesAbove,
  type TrailEntry,
  type VisitedPage,
} from "../utils/breadcrumbTrail";
import { useAuthStore } from "./useAuthStore";
import { useEafNavigationStore } from "./useEafNavigationStore";
import { useLayoutStore } from "./useLayoutStore";

/** How many visited pages are remembered; the longest unvisited are forgotten first. */
const MAX_VISITED = 50;

/**
 * Where the page is, for the header's breadcrumb: its menu page, the pages above it by path and the page
 * itself, each leading back to where it was left. Levels are fixed: moving to another record of the same
 * depth replaces it. The shell follows the router (`visit`); a page names itself with useBreadcrumb.
 */
export const useBreadcrumbStore = defineStore("eaf-breadcrumb", () => {
  const navigation = useEafNavigationStore();
  const layout = useLayoutStore();
  const auth = useAuthStore();

  /** By key, the most recently visited last */
  const visited = reactive(new Map<string, VisitedPage>());
  const current = ref<{ key: string; path: string; parent?: string }>();

  const menuEntries = computed(() =>
    navigation.menuModules.flatMap((group) =>
      group.items.map((item) => ({ group, item })),
    ),
  );

  function visit(route: RouteLocationNormalized): void {
    const key = pageKey(route);
    const existing = visited.get(key);
    visited.delete(key);
    visited.set(key, {
      key,
      fullPath: route.fullPath,
      basePath: basePathOf(route),
      // Preserve label/title from the previous visit — they outlive navigation
      label: existing?.label,
      title: existing?.title,
    });
    for (const oldest of [...visited.keys()].slice(0, -MAX_VISITED)) {
      visited.delete(oldest);
    }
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

  /** The named levels, top first; the page the user is on isn't one while it loads its name. */
  const trail = computed<TrailEntry[]>(() => {
    if (!location.value) return [];
    const { key, path, menuPath, isMenuPage } = location.value;

    const menuEntry = menuEntries.value.find(
      ({ item }) => item.path === menuPath,
    );
    const menu: TrailEntry[] = menuEntry
      ? [
          {
            key: menuEntry.item.path,
            fullPath:
              visited.get(menuEntry.item.path)?.fullPath ?? menuEntry.item.path,
            menu: menuEntry,
            isCurrent: isMenuPage,
          },
        ]
      : [];
    if (isMenuPage) return menu;

    const here = visited.get(key);
    const pages = [
      ...pagesAbove(path, key, menuPath, visited.values()),
      ...(here ? [here] : []),
    ].map((page) => ({
      key: page.key,
      fullPath: page.fullPath,
      label: page.label ?? page.title,
      isCurrent: page.key === key,
    }));
    return [...menu, ...pages.filter((page) => page.label)];
  });

  /** The nearest level above the page, where "back" leads. */
  const back = computed(() =>
    trail.value.filter((entry) => !entry.isCurrent).at(-1),
  );

  /** Names the page with this key, here and wherever it shows up above another page later. */
  function setLabel(key: string, label: string): void {
    const page = visited.get(key);
    if (page) page.label = label;
  }

  // A page that gives no label of its own is named by its tab's title, kept once the user leaves it.
  // After rendering, so the title is the new page's, not the one it replaced.
  watchEffect(
    () => {
      if (!location.value || location.value.isMenuPage) return;
      const title = layout.pageTitles.at(-1)?.();
      if (title) {
        const page = visited.get(location.value.key);
        if (page) page.title = title;
      }
    },
    { flush: "post" },
  );

  // Pages and names belong to the user who saw them.
  watch(
    () => auth.isAuthenticated,
    (isAuthenticated) => {
      if (isAuthenticated) return;
      visited.clear();
      current.value = undefined;
    },
  );

  return { trail, back, visit, setLabel };
});
