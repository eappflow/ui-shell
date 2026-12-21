import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createMemoryHistory, createRouter } from "vue-router";
import PrimeVue from "primevue/config";
import ToastService from "primevue/toastservice";
import ConfirmationService from "primevue/confirmationservice";
import { createEafI18n } from "../../composables/createEafI18n";
import { useEafNavigationStore } from "../../stores/useEafNavigationStore";
import { useLayoutStore } from "../../stores/useLayoutStore";
import { useUserPreferencesStore } from "../../stores/useUserPreferencesStore";
import { useAuthStore } from "../../stores/useAuthStore";
import { USER_PREFERENCES_SERVICE_KEY } from "../../services/interfaces";
import AppMenuSearch from "../AppMenuSearch.vue";
import AppMainMenu from "../AppMainMenu.vue";
import AuthorizedLayout from "../../layouts/AuthorizedLayout.vue";

let wrapper: VueWrapper | undefined;

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("min-width: 768px"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
});

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: { template: "<div>Home</div>" } },
      { path: "/users", component: { template: "<div>Users</div>" } },
      { path: "/invoices", component: { template: "<div>Invoices</div>" } },
      { path: "/reports", component: { template: "<div>Reports</div>" } },
      { path: "/login", component: { template: "<div>Login</div>" } },
    ],
  });
}

describe("AppMenuSearch", () => {
  it("clears text with the clear button and keeps focus", async () => {
    const i18n = createEafI18n([]).i18n;
    wrapper = mount(AppMenuSearch, {
      attachTo: document.body,
      props: {
        modelValue: "inv",
        showShortcut: true,
      },
      global: {
        plugins: [PrimeVue, i18n],
      },
    });

    const clearBtn = wrapper.get('[data-testid="menu-search-clear"]');
    await clearBtn.trigger("click");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([""]);
    expect(document.activeElement).toBe(
      wrapper.get('[data-testid="menu-search-input"]').element,
    );
  });

  it("clears on first Escape and blurs on second Escape", async () => {
    const i18n = createEafI18n([]).i18n;
    const w = mount(AppMenuSearch, {
      attachTo: document.body,
      props: {
        modelValue: "rep",
        "onUpdate:modelValue": (val: string) => {
          void w.setProps({ modelValue: val });
        },
      },
      global: {
        plugins: [PrimeVue, i18n],
      },
    });
    wrapper = w;

    const input = w.get('[data-testid="menu-search-input"]');
    (input.element as HTMLInputElement).focus();
    expect(document.activeElement).toBe(input.element);

    await input.trigger("keydown", { key: "Escape" });
    expect(w.props("modelValue")).toBe("");
    expect(document.activeElement).toBe(input.element);

    await input.trigger("keydown", { key: "Escape" });
    expect(document.activeElement).not.toBe(input.element);
  });

  it("emits submit on Enter", async () => {
    const i18n = createEafI18n([]).i18n;
    wrapper = mount(AppMenuSearch, {
      props: { modelValue: "inv" },
      global: { plugins: [PrimeVue, i18n] },
    });

    await wrapper
      .get('[data-testid="menu-search-input"]')
      .trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("submit")).toHaveLength(1);
  });
});

describe("AppMainMenu search", () => {
  async function mountMenu(props: { compact?: boolean; search?: string } = {}) {
    const pinia = createPinia();
    setActivePinia(pinia);
    const router = createTestRouter();
    await router.push("/");
    await router.isReady();

    const navStore = useEafNavigationStore();
    navStore.setMenuModules([
      {
        name: "General",
        icon: "pi pi-home",
        items: [
          { name: "Dashboard", path: "/", icon: "pi pi-home" },
          { name: "Users", path: "/users", icon: "pi pi-users" },
        ],
      },
      {
        name: "Finance",
        icon: "pi pi-wallet",
        items: [
          { name: "Invoices", path: "/invoices", icon: "pi pi-file" },
          { name: "Reports", path: "/reports", icon: "pi pi-chart-bar" },
        ],
      },
    ]);

    const layoutStore = useLayoutStore();
    const authStore = useAuthStore();
    const preferencesStore = useUserPreferencesStore();

    wrapper = mount(AppMainMenu, {
      props,
      global: {
        plugins: [pinia, router, PrimeVue, createEafI18n([]).i18n],
        provide: {
          [USER_PREFERENCES_SERVICE_KEY as symbol]: {
            get: () => ({}),
            save: () => undefined,
          },
        },
      },
    });

    return { wrapper, router, layoutStore, authStore, preferencesStore };
  }

  it("finds items inside folded groups and hides pinned items while searching", async () => {
    const { wrapper, layoutStore, authStore, preferencesStore } =
      await mountMenu();
    authStore.user = {
      id: "1",
      login: "user",
      firstName: "Test",
      lastName: "User",
      permissions: [],
    };
    await flushPromises();
    preferencesStore.togglePin("/");
    layoutStore.toggleMenuGroup("Finance");
    await nextTick();

    // Without search, Finance is folded so Invoices is hidden, and Pinned is shown
    expect(wrapper.text()).not.toContain("Invoices");
    expect(wrapper.text()).toContain("Pinned");

    await wrapper.setProps({ search: "invoi" });
    expect(wrapper.text()).toContain("Invoices");
    expect(wrapper.text()).not.toContain("Dashboard");
    expect(wrapper.text()).not.toContain("Pinned");
  });

  it("ignores search when rendered in compact rail mode", async () => {
    const { wrapper } = await mountMenu({ compact: true, search: "invoi" });
    expect(wrapper.text()).toContain("Dashboard");
    expect(wrapper.text()).toContain("Invoices");
  });

  it("shows empty state when nothing matches", async () => {
    const { wrapper } = await mountMenu({ search: "nonexistent" });
    expect(wrapper.find('[data-testid="menu-search-empty"]').exists()).toBe(
      true,
    );
  });

  it("navigates to the first matching item via openFirstMatch", async () => {
    const { wrapper, router } = await mountMenu({ search: "rep" });
    const vm = wrapper.vm as unknown as { openFirstMatch: () => boolean };
    expect(vm.openFirstMatch()).toBe(true);
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/reports");
    expect(wrapper.emitted("item-click")).toHaveLength(1);
  });
});

describe("AuthorizedLayout Ctrl+K shortcut", () => {
  it("opens peek on a collapsed desktop sidebar and focuses the search input on Ctrl+K", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const router = createTestRouter();
    await router.push("/");
    await router.isReady();

    const layoutStore = useLayoutStore();
    layoutStore.setSidebarCollapsed(true);

    const navStore = useEafNavigationStore();
    navStore.setMenuModules([
      {
        name: "Finance",
        icon: "pi pi-wallet",
        items: [{ name: "Invoices", path: "/invoices", icon: "pi pi-file" }],
      },
    ]);

    wrapper = mount(AuthorizedLayout, {
      attachTo: document.body,
      global: {
        plugins: [
          pinia,
          router,
          PrimeVue,
          ToastService,
          ConfirmationService,
          createEafI18n([]).i18n,
        ],
      },
    });

    const sidebar = wrapper.get('[data-testid="app-sidebar"]');
    expect(sidebar.attributes("data-collapsed")).toBe("true");
    expect(sidebar.attributes("data-peek")).toBe("false");

    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }),
    );
    await nextTick();
    await nextTick();
    await nextTick();

    expect(sidebar.attributes("data-peek")).toBe("true");
    const input = wrapper.get('[data-testid="menu-search-input"]');
    expect(document.activeElement).toBe(input.element);

    // Pressing Escape on an empty input blurs it and closes the peek
    await input.trigger("keydown", { key: "Escape" });
    await nextTick();
    expect(sidebar.attributes("data-peek")).toBe("false");
  });
});
