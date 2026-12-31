// Types
export type {
  Permission,
  EafMenuItem,
  EafMenuModule,
  EafMenuSource,
  EafFilteredMenuModule,
  NavigationGuardOptions,
  ToastMessage,
  ValidationMessage,
} from "./types";

// Utils
export {
  SHELL_VERSION,
  STORAGE_KEYS,
  eventBus,
  filterVisibleMenuModules,
  filterVisibleMenuItems,
  isMenuItemVisible,
  hasAnyPermission,
} from "./utils";

// ─── Router / Guards ────────────────────────────────────────────────────────
export { createNavigationGuards } from "./router/navigationGuards";
export { createPublicRoutes } from "./router/publicRoutes";
export { buildModuleRoutes } from "./router/buildModuleRoutes";

// ─── Module Registry ─────────────────────────────────────────────────────
export { configureModules } from "./plugins";

// ─── Stores ─────────────────────────────────────────────────────────────────
export { useAuthStore } from "./stores/useAuthStore";
export { useLayoutStore } from "./stores/useLayoutStore";

// ─── Services / DI ──────────────────────────────────────────────────────────
export type {
  AuthService,
  TokenAuthService,
  SessionAuthService,
  MenuService,
  ThemeService,
  UserPreferences,
  UserPreferencesService,
  MicrosoftSSOService,
  GoogleSSOService,
  AiChatService,
} from "./services/interfaces";

// ─── Vue Plugin ─────────────────────────────────────────────────────────────
export { EAppFlowUIShell } from "./plugin";
export type { EAppFlowUIShellPluginOptions } from "./plugin";
export {
  AUTH_SERVICE_KEY,
  MENU_SERVICE_KEY,
  THEME_SERVICE_KEY,
  USER_PREFERENCES_SERVICE_KEY,
  APP_CONFIG_KEY,
  AI_CHAT_SERVICE_KEY,
} from "./services/interfaces";
export { createDefaultAuthService } from "./services/defaultAuthService";
export {
  createDefaultMenuService,
  createStaticMenuService,
} from "./services/defaultMenuService";
export { createDefaultThemeService } from "./services/defaultThemeService";
export { createDefaultUserPreferencesService } from "./services/defaultUserPreferencesService";

// ─── Composables ───────────────────────────────────────────────────────────
export { useEafAuth as useAuth } from "./composables/useEafAuth";
export { useEafNavigation } from "./composables/useEafNavigation";
export { usePinnedPages } from "./composables/usePinnedPages";
export { useEafLayout as useLayout } from "./composables/useEafLayout";
export { usePageTitle } from "./composables/usePageTitle";
export { useBreadcrumb } from "./composables/useBreadcrumb";
export {
  createScopedI18n,
  type ScopedT,
  type ScopedI18nComposer,
} from "./composables/createScopedI18n";
export { getEafI18n } from "./composables/createEafI18n";

// ─── Views ─────────────────────────────────────────────────────────────────
export { default as EafAiChatView } from "./views/AiChatView.vue";

// ─── Components ────────────────────────────────────────────────────────────
export { default as EafGoogleSignInButton } from "./components/GoogleSignInButton.vue";

// ─── Types ──────────────────────────────────────────────────────────────────
export type {
  User,
  AuthState,
  LoginRequest,
  MicrosoftSSOLoginRequest,
  GoogleSSOLoginRequest,
  AuthResult,
  RefreshRequest,
  LogoutRequest,
  PasswordResetRequest,
  PasswordResetConfirm,
  ChangePasswordRequest,
  PasswordResetTokenState,
  PasswordResetTokenStatus,
  EafAuthConfig,
  ThemeSettings,
  ThemeColorName,
  EafThemeConfig,
  AppConfig,
  EafAreaConfig,
  EafAuthorizedAreaConfig,
  EafMenuConfig,
  EafLogo,
  EafClasses,
  EafModule,
  ModuleRegistrationResult,
  AiConversation,
  AiChatMessage,
  AiClientTool,
  AiToolCall,
  AiToolResult,
  AiChatReply,
  EafAiToolConfig,
} from "./types";
