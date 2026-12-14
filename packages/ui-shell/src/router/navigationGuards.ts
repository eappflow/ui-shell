import type { Router } from "vue-router";
import { until } from "@vueuse/core";
import { useAuthStore } from "../stores/useAuthStore";
import { useEafNavigationStore } from "../stores/useEafNavigationStore";
import type { EafFilteredMenuModule, NavigationGuardOptions } from "../types";

function normalizePath(path: string): string {
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

function firstVisibleMenuPath(
  visibleMenuModules: EafFilteredMenuModule[],
  currentPath: string,
): string | undefined {
  const normalizedCurrent = normalizePath(currentPath);
  return visibleMenuModules
    .flatMap((mod) => mod.items)
    .find((item) => item.path && normalizePath(item.path) !== normalizedCurrent)
    ?.path;
}

/**
 * Creates navigation guards for the application.
 *
 * Features:
 * - Waits for auth initialization before checking
 * - Redirects unauthenticated users to login
 * - Prevents authenticated users from accessing login
 * - Handles permission-based route access
 * - Redirects unmatched layout root (e.g. "/" with no index child route)
 *   to the first visible sidebar menu item
 *
 * @param router - Vue Router instance
 * @param options - Optional configuration
 */
export function createNavigationGuards(
  router: Router,
  options: NavigationGuardOptions = {},
) {
  const {
    requireAuth = true,
    loginRoute = "/login",
    forbiddenRoute = "/no-access",
    layoutName = "app-layout",
  } = options;

  router.beforeEach(async (to, _from, next) => {
    const authStore = useAuthStore();

    // Allow public routes without auth
    if (to.meta?.public) {
      next();
      return;
    }

    // Wait for auth initialization to complete
    await until(() => authStore.isInitializing).toBe(false);

    // Check authentication
    if (requireAuth && !authStore.isAuthenticated) {
      next({ path: loginRoute, query: { redirect: to.fullPath } });
      return;
    }

    // If authenticated and trying to access login, redirect to home
    if (to.path === loginRoute && authStore.isAuthenticated) {
      next("/");
      return;
    }

    // Check route-level permissions (meta.permissions)
    const requiredPermissions = to.meta?.permissions as string[] | undefined;
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasAccess = requiredPermissions.some((perm) =>
        authStore.hasPermission(perm),
      );
      if (!hasAccess) {
        next(forbiddenRoute);
        return;
      }
    }

    // If landing on the layout route with no matching child route, redirect to
    // the first visible item in the sidebar instead of rendering an empty view.
    const isUnmatchedLayoutRoot =
      to.matched.length === 1 &&
      (to.matched[0].name === layoutName ||
        (to.path === "/" && to.matched[0].children.length > 0));

    if (isUnmatchedLayoutRoot) {
      const navigationStore = useEafNavigationStore();
      await until(() => navigationStore.loadingMenuSources).toBe(false);

      const target = firstVisibleMenuPath(
        navigationStore.visibleMenuModules,
        to.path,
      );

      if (target) {
        next({ path: target, replace: true });
        return;
      }
    }

    next();
  });
}
