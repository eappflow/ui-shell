import { defineStore } from "pinia";
import { computed, ref, watchEffect } from "vue";
import type { RouteLocationNormalized } from "vue-router";
import type { EafMenuItem, EafMenuModule } from "../types";
import {
  menuPathOf,
  nextTrail,
  pageKey,
  type TrailEntry,
} from "../utils/breadcrumbTrail";
import { useEafNavigationStore } from "./useEafNavigationStore";
import { useLayoutStore } from "./useLayoutStore";

/**
 * The way the user came to the page they're on, from the menu page they started at, for the header's
 * breadcrumb: each page on it leads back to where it was left. The shell follows the router (`visit`);
 * a page names itself with useBreadcrumb.
 */
export const useBreadcrumbStore = defineStore("eaf-breadcrumb", () => {
  const navigation = useEafNavigationStore();
  const layout = useLayoutStore();

  const trail = ref<TrailEntry[]>([]);

  const menuEntries = computed(() =>
    navigation.menuModules.flatMap((group) =>
      group.items.map((item) => ({ group, item })),
    ),
  );

  function visit(route: RouteLocationNormalized): void {
    const menuPaths = menuEntries.value.map(({ item }) => item.path);
    const isMenuPage = menuPaths.includes(route.path);
    trail.value = nextTrail(trail.value, {
      key: isMenuPage ? route.path : pageKey(route),
      fullPath: route.fullPath,
      isMenuPage,
      menuPath:
        route.meta.breadcrumbParent ?? menuPathOf(route.path, menuPaths),
    });
  }

  /** Names the page with this key, while it's on the trail. */
  function setLabel(key: string, label: string): void {
    const entry = trail.value.find((page) => page.key === key);
    if (entry) entry.label = label;
  }

  /** The menu item a trail starts at, and its group. */
  function menuItemOf(
    path: string,
  ): { group: EafMenuModule; item: EafMenuItem } | undefined {
    return menuEntries.value.find(({ item }) => item.path === path);
  }

  // A page that gives no label of its own is named by its tab's title, kept once the user leaves it.
  watchEffect(() => {
    const current = trail.value.at(-1);
    const title = layout.pageTitles.at(-1)?.();
    if (current && !current.menuPath && title) current.titleLabel = title;
  });

  return { trail, visit, setLabel, menuItemOf };
});
