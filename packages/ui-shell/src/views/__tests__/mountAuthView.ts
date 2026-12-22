import { vi } from "vitest";
import { type Component } from "vue";
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia } from "pinia";
import {
  createMemoryHistory,
  createRouter,
  createWebHistory,
  type RouterHistory,
} from "vue-router";
import PrimeVue from "primevue/config";
import ToastService from "primevue/toastservice";
import { EAF_FORM_KEY } from "@eappflow/ui-shell-components";
import { createEafI18n } from "../../composables/createEafI18n";
import { defaultParseApiError } from "../../services/defaultParseApiError";
import {
  APP_CONFIG_KEY,
  AUTH_SERVICE_KEY,
  type AuthService,
} from "../../services/interfaces";
import type { AppConfig, I18nConfig } from "../../types";
import type { Composer } from "vue-i18n";

/** An `AuthService` whose methods are all spies that resolve; `overrides` replace some */
export function createAuthServiceMock(
  overrides: Partial<AuthService> = {},
): AuthService {
  return {
    login: vi.fn(async () => ({ accessToken: "a", refreshToken: "r" })),
    logout: vi.fn(async () => {}),
    getCurrentUser: vi.fn(async () => {
      throw new Error("not signed in");
    }),
    requestPasswordReset: vi.fn(async () => {}),
    confirmPasswordReset: vi.fn(async () => {}),
    changePassword: vi.fn(async () => {}),
    linkMicrosoftAccount: vi.fn(async () => {}),
    ...overrides,
  };
}

/** What the API answers on a 422, in the shape `defaultParseApiError` reads */
export function validationError(errors: Record<string, string[]>): unknown {
  return {
    response: {
      status: 422,
      data: { success: false, validationErrors: errors },
    },
  };
}

interface MountOptions {
  authService?: AuthService;
  appConfig?: Partial<AppConfig>;
  /** The URL to open (`/recover-password#token=x`), default "/" */
  url?: string;
  /** Host messages merged over the shell's own, by locale */
  messages?: Record<string, Record<string, unknown>>;
  locale?: "en" | "pl";
  /** The browser's own history (needed where `history.state` matters) instead of an in-memory one */
  webHistory?: boolean;
}

/**
 * Mounts one of the shell's auth views the way the plugin does: i18n with the
 * shell's texts, the API error parser, the app config and an `AuthService`,
 * inside a router that knows the public routes.
 */
export async function mountAuthView(
  view: Component,
  {
    authService = createAuthServiceMock(),
    appConfig = {},
    url = "/",
    messages = {},
    locale = "en",
    webHistory = false,
  }: MountOptions = {},
) {
  const history: RouterHistory = webHistory
    ? createWebHistory()
    : createMemoryHistory();
  const stub = { render: () => null };
  const router = createRouter({
    history,
    routes: [
      { path: "/login", name: "login", component: stub },
      { path: "/restore-password", name: "restore-password", component: stub },
      {
        path: "/recover-password/:token?",
        name: "recover-password",
        component: stub,
      },
      { path: "/:rest(.*)*", component: stub },
    ],
  });
  await router.push(url);
  await router.isReady();

  // The language the previous mount switched to is remembered, so a test starts from its own
  localStorage.setItem("locale", locale);
  const { i18n } = createEafI18n([], {
    defaultLanguage: "en",
    supportedLanguages: [
      { localeCode: "en", displayName: "English" },
      { localeCode: "pl", displayName: "Polski" },
    ],
    messages: messages as I18nConfig["messages"],
  });
  (i18n.global as unknown as Composer).locale.value = locale;

  const wrapper = mount(view, {
    global: {
      plugins: [createPinia(), router, PrimeVue, ToastService, i18n],
      provide: {
        [AUTH_SERVICE_KEY as symbol]: authService,
        [APP_CONFIG_KEY as symbol]: {
          name: "Test",
          version: "0",
          ...appConfig,
        },
        [EAF_FORM_KEY as symbol]: defaultParseApiError,
      },
      stubs: { UnauthorizedEafLogo: true },
    },
  });
  await flushPromises();
  return { wrapper, router, authService, i18n };
}

/** Types into the `<input>` of the form item with the field's path as test id */
export async function fillField(
  wrapper: ReturnType<typeof mount>,
  path: string,
  value: string,
): Promise<void> {
  await wrapper.find(`[data-testid="${path}"] input`).setValue(value);
}
