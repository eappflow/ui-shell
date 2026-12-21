import { inject, type InjectionKey } from "vue";
import { useLayoutStore } from "../stores/useLayoutStore";
import type { ThemeColorName } from "../types";

export interface LayoutContext {
  menuSearch: string;
  sidebarCollapsed: boolean;
  darkMode: boolean;
  primaryColor: ThemeColorName;
  /** Primary colors offered in the theme picker (from `AppConfig.theme`) */
  availableColors: readonly ThemeColorName[];
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleDarkMode: () => void;
  setDarkMode: (enabled: boolean) => void;
  setPrimaryColor: (color: ThemeColorName) => void;
}

export const LAYOUT_KEY: InjectionKey<LayoutContext> = Symbol("layout");

export function useEafLayout(): LayoutContext {
  const store = useLayoutStore();
  const injected = inject<LayoutContext | null>(LAYOUT_KEY, null);

  if (injected) {
    return injected;
  }

  return {
    get menuSearch() {
      return store.menuSearch;
    },
    set menuSearch(query: string) {
      store.setMenuSearch(query);
    },
    get sidebarCollapsed() {
      return store.sidebarCollapsed;
    },
    get darkMode() {
      return store.darkMode;
    },
    get primaryColor() {
      return store.primaryColor;
    },
    get availableColors() {
      return store.availableColors;
    },
    toggleSidebar: store.toggleSidebar,
    setSidebarCollapsed: store.setSidebarCollapsed,
    toggleDarkMode: store.toggleDarkMode,
    setDarkMode: store.setDarkMode,
    setPrimaryColor: store.setPrimaryColor,
  };
}
