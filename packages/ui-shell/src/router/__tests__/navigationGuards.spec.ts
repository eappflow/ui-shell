import { describe, it, expect, vi } from "vitest";
import {
  createMemoryHistory,
  createRouter,
  type RouteRecordRaw,
} from "vue-router";
import { createPinia, setActivePinia } from "pinia";
import { mount, flushPromises } from "@vue/test-utils";
import { buildModuleRoutes } from "../buildModuleRoutes";
import { createNavigationGuards } from "../navigationGuards";
import { createPublicRoutes } from "../publicRoutes";
import { useAuthStore } from "../../stores/useAuthStore";
import { useEafNavigationStore } from "../../stores/useEafNavigationStore";
import {
  AUTH_SERVICE_KEY,
  type SessionAuthService,
} from "../../services/interfaces";
import type {
  EafMenuItem,
  EafMenuModule,
  EafMenuSource,
  EafModule,
  User,
} from "../../types";

const page = { template: "<div />" };
const layout = { template: "<router-view />" };

function createUser(permissions: string[] = []): User {
  return {
    id: "1",
    login: "bob",
    firstName: "Bob",
    lastName: "Builder",
    permissions,
  };
}

function createAuthService(user: User | null): SessionAuthService {
  return {
    mode: "session",
    login: vi.fn(async () => {}),
    logout: vi.fn(async () => {}),
    getCurrentUser: vi.fn(async () => {
      if (!user) throw new Error("Unauthenticated");
      return user;
    }),
    requestPasswordReset: vi.fn(async () => {}),
    confirmPasswordReset: vi.fn(async () => {}),
    changePassword: vi.fn(async () => {}),
    linkMicrosoftAccount: vi.fn(async () => {}),
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

async function setup(
  options: {
    user?: User | null;
    routes?: RouteRecordRaw[];
    menuModules?: EafMenuModule[];
    menuSources?: EafMenuSource[];
    layoutPath?: string;
  } = {},
) {
  const {
    user = createUser(),
    routes = [
      { path: "orders", name: "orders", component: page },
      { path: "admin", name: "admin", component: page },
      { path: "reports", name: "reports", component: page },
    ],
    menuModules = [],
    menuSources = [],
    layoutPath,
  } = options;

  const pinia = createPinia();
  setActivePinia(pinia);

  const mod: EafModule = {
    id: "test",
    name: "Test",
    routes,
  };

  const router = createRouter({
    history: createMemoryHistory(),
    routes: buildModuleRoutes([mod], {
      layout,
      publicRoutes: createPublicRoutes(),
      layoutPath,
    }),
  });

  createNavigationGuards(router);

  let auth!: ReturnType<typeof useAuthStore>;
  let navigation!: ReturnType<typeof useEafNavigationStore>;

  mount(
    {
      setup() {
        auth = useAuthStore();
        navigation = useEafNavigationStore();
        navigation.setMenuModules(menuModules);
        if (menuSources.length > 0) {
          navigation.setMenuSources(
            menuSources.map((source) => ({ moduleId: "test", source })),
          );
        }
        return () => null;
      },
    },
    {
      global: {
        plugins: [pinia, router],
        provide: { [AUTH_SERVICE_KEY as symbol]: createAuthService(user) },
      },
    },
  );

  await flushPromises();
  return { router, auth, navigation };
}

describe("createNavigationGuards — fallback from unmatched layout root", () => {
  it("redirects / to the first visible sidebar item when no index route is defined", async () => {
    const { router } = await setup({
      menuModules: [
        {
          name: "Sales",
          icon: "pi pi-shop",
          items: [
            { name: "Orders", path: "/orders", permissions: [] },
            { name: "Reports", path: "/reports", permissions: [] },
          ],
        },
      ],
    });

    await router.push("/");
    expect(router.currentRoute.value.path).toBe("/orders");
  });

  it("picks the first item visible to the current user's permissions", async () => {
    const { router } = await setup({
      user: createUser(["Reports.Read"]),
      menuModules: [
        {
          name: "Admin",
          icon: "pi pi-shield",
          items: [{ name: "Admin", path: "/admin", permissions: ["Admin"] }],
        },
        {
          name: "Analytics",
          icon: "pi pi-chart-bar",
          items: [
            {
              name: "Hidden",
              path: "/orders",
              isVisible: () => false,
            },
            {
              name: "Reports",
              path: "/reports",
              permissions: ["Reports.Read"],
            },
          ],
        },
      ],
    });

    await router.push("/");
    expect(router.currentRoute.value.path).toBe("/reports");
  });

  it("does not redirect when a child route explicitly handles /", async () => {
    const { router } = await setup({
      routes: [
        { path: "", name: "dashboard", component: page },
        { path: "orders", name: "orders", component: page },
      ],
      menuModules: [
        {
          name: "Sales",
          icon: "pi pi-shop",
          items: [{ name: "Orders", path: "/orders", permissions: [] }],
        },
      ],
    });

    await router.push("/");
    expect(router.currentRoute.value.path).toBe("/");
    expect(router.currentRoute.value.name).toBe("dashboard");
  });

  it("skips menu items pointing to the current path to avoid a redirect loop", async () => {
    const { router } = await setup({
      menuModules: [
        {
          name: "Main",
          icon: "pi pi-home",
          items: [
            { name: "Home", path: "/", permissions: [] },
            { name: "Orders", path: "/orders", permissions: [] },
          ],
        },
      ],
    });

    await router.push("/");
    expect(router.currentRoute.value.path).toBe("/orders");
  });

  it("stays on / when the user has no visible menu items", async () => {
    const { router } = await setup({
      user: createUser([]),
      menuModules: [
        {
          name: "Admin",
          icon: "pi pi-shield",
          items: [{ name: "Admin", path: "/admin", permissions: ["Admin"] }],
        },
      ],
    });

    await router.push("/");
    expect(router.currentRoute.value.path).toBe("/");
  });

  it("waits for async menuSources even when later groups have static items", async () => {
    const loadDeferred = deferred<EafMenuItem[]>();
    const { router } = await setup({
      routes: [
        { path: "dashboards/my-day", name: "my-day", component: page },
        { path: "orders", name: "orders", component: page },
      ],
      menuModules: [
        {
          name: "Dashboards",
          icon: "pi pi-home",
          items: [],
        },
        {
          name: "Sales",
          icon: "pi pi-shop",
          items: [{ name: "Orders", path: "/orders", permissions: [] }],
        },
      ],
      menuSources: [
        {
          group: "Dashboards",
          load: () => loadDeferred.promise,
        },
      ],
    });

    const nav = router.push("/");
    loadDeferred.resolve([{ name: "Mój dzień", path: "/dashboards/my-day" }]);
    await nav;

    expect(router.currentRoute.value.path).toBe("/dashboards/my-day");
  });

  it("redirects from a custom layoutPath when no index child route exists", async () => {
    const { router } = await setup({
      layoutPath: "/app",
      routes: [{ path: "orders", name: "orders", component: page }],
      menuModules: [
        {
          name: "Sales",
          icon: "pi pi-shop",
          items: [{ name: "Orders", path: "/app/orders", permissions: [] }],
        },
      ],
    });

    await router.push("/app");
    expect(router.currentRoute.value.path).toBe("/app/orders");
  });

  it("still redirects unauthenticated users to /login instead of a sidebar item", async () => {
    const { router } = await setup({
      user: null,
      menuModules: [
        {
          name: "Sales",
          icon: "pi pi-shop",
          items: [{ name: "Orders", path: "/orders", permissions: [] }],
        },
      ],
    });

    await router.push("/");
    expect(router.currentRoute.value.path).toBe("/login");
    expect(router.currentRoute.value.query.redirect).toBe("/");
  });
});
