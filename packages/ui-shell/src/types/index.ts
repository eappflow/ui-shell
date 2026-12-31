import type { RouteRecordRaw } from "vue-router";
import type { App, MaybeRefOrGetter } from "vue";
import type { EafClasses } from "./eaf-classes";
import type { EafLogo } from "./eaf-logo";
import type { EafAiTool } from "@eappflow/ui-shell-components";
import { I18nOptions } from "vue-i18n";

// ─── Route meta augmentation ─────────────────────────────────────────────────

declare module "vue-router" {
  interface RouteMeta {
    /** Module that contributed this route (set automatically on registration) */
    moduleId?: string;
    /** Whether the route is public (no auth required) */
    public?: boolean;
    /** Required permissions to access the route (OR logic) */
    permissions?: Permission[];
    /**
     * The menu page the route belongs to in the header's breadcrumb, for a route whose path doesn't start
     * with it. Left out, the menu item whose path the route's path starts with.
     */
    breadcrumbParent?: string;
  }
}

// ─── User ────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  login: string;
  firstName: string;
  lastName: string;
  email?: string;
  permissions: Permission[];
  tenantId?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  accessToken: string | null;
}

// ─── Auth requests / responses ───────────────────────────────────────────────

export interface LoginRequest {
  login: string;
  password: string;
}

export interface MicrosoftSSOLoginRequest {
  accessToken: string;
}

export interface GoogleSSOLoginRequest {
  /** The Google ID token (a JWT) handed back by Google Identity Services */
  credential: string;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface LogoutRequest {
  /** Lets the backend end the session; `null` in session mode or when none is stored. */
  refreshToken: string | null;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetConfirm {
  token: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** What a reset or invitation link's token is worth right now */
export type PasswordResetTokenState = "valid" | "invalid" | "expired" | "used";

/**
 * The answer of the optional `AuthService.validatePasswordResetToken` - lets the
 * recover-password page tell about a dead link before the user types a password.
 */
export interface PasswordResetTokenStatus {
  state: PasswordResetTokenState;
  /** `"invitation"` switches the page to "Set your password" wording, `"reset"` (or omitted) keeps "Reset your password" */
  purpose?: "invitation" | "reset";
  /** The account the link is for, shown on the page when present */
  username?: string;
  /** ISO 8601, shows "This link is valid until ..." when present */
  expiresAt?: string;
}

/** Password pages options a host application can configure via {@link AppConfig.auth}. */
export interface EafAuthConfig {
  password?: {
    /** Shortest password the change/recover forms accept, checked on the client. Default 6. */
    minLength?: number;
  };
  passwordReset?: {
    /**
     * After the password is set, go to the login page, which shows a success
     * notice, instead of showing a success panel on the recover page. Default false.
     */
    redirectToLoginOnSuccess?: boolean;
  };
}

// ─── Theme ───────────────────────────────────────────────────────────────────

export interface ThemeSettings {
  darkMode: boolean;
  primaryColor: ThemeColorName;
}

/**
 * Name of a primitive color palette defined by the host's PrimeVue preset,
 * e.g. `"blue"` or a custom `"azure"`.
 */
export type ThemeColorName = string;

/** Theme options a host application can configure via {@link AppConfig}. */
export interface EafThemeConfig {
  /**
   * Primary colors offered in the theme picker, the first one is the default.
   * Every entry must be a primitive palette of the host's preset. Empty hides
   * the picker and leaves the preset's own primary alone.
   */
  colors?: readonly ThemeColorName[];
}

// ─── Module System ───────────────────────────────────────────────────────────

/**
 * Standard module interface for eAppFlow modules.
 *
 * Each module (e.g. Identity, Sales, Administration) implements this
 * interface to contribute routes, menu items, permissions and optionally
 * an install hook to the shell.
 */
export interface EafModule {
  /** Unique module identifier (e.g. "identity") */
  id: string;
  /** Human-readable module name */
  name: string;
  /** Module version */
  version?: string;
  /** Vue Router routes contributed by this module */
  routes?: RouteRecordRaw[];
  /** Menu modules contributed by this module */
  menuModules?: EafMenuModule[];
  /** Menu items known only at run time, e.g. the user's own records */
  menuSources?: EafMenuSource[];
  /** AI chat tools contributed by this module */
  aiTools?: EafAiToolConfig[];
  /** Translation messages for the module's menu items (resolved via i18n) */
  menuI18nMessages?: I18nOptions["messages"];
  /** Permissions declared by this module (for documentation / validation) */
  permissions?: Permission[];

  /**
   * Optional install hook called when the module is registered.
   * Use this to provide DI keys, register components, etc.
   */
  install?(app: App, config?: unknown): void | Promise<void>;
}

export interface ModuleRegistrationResult {
  /** All routes collected from modules */
  routes: RouteRecordRaw[];
  /** All menu modules collected from modules */
  menuModules: EafMenuModule[];
  /** All permissions collected from modules (deduplicated) */
  permissions: Permission[];
  /** IDs of all registered modules */
  moduleIds: string[];
}

// ─── Shared core types for the eAppFlow UI Shell ─────────────────────────

/** Common permission type (opaque string — defined by host app) */
export type Permission = string;

// ─── Navigation / Menu ───────────────────────────────────────────────────────

export interface EafMenuItem {
  name: string;
  /**
   * Translation key for the item's label, resolved via the global i18n
   * instance. When set and a translation exists, it is shown instead of
   * `name` (which then acts as the fallback label).
   */
  nameKey?: string;
  icon?: string;
  path: string;
  component?: () => Promise<unknown>;
  permissions?: Permission[];
  isVisible?: (userPermissions: Permission[]) => boolean;
}

export interface EafMenuModule {
  name: string;
  /**
   * Translation key for the group's label, resolved the same way as
   * `EafMenuItem.nameKey` (see there for the full explanation).
   */
  nameKey?: string;
  icon: string;
  items: EafMenuItem[];
  isVisible?: (userPermissions: Permission[]) => boolean;
}

/** A group the user may see, its `isVisible` already checked */
export type EafFilteredMenuModule = Omit<EafMenuModule, "isVisible">;

/**
 * Menu items loaded for the signed-in user, e.g. their own dashboards. The
 * shell loads them on sign-in, drops them on sign-out and loads them again on
 * `useEafNavigation().reloadMenuSource(source)`.
 */
export interface EafMenuSource {
  /** `name` of the menu group the items go to, after the group's own items */
  group: string;
  /** Users without any of them get no items, and no request is made */
  permissions?: Permission[];
  load(): Promise<EafMenuItem[]>;
}

// ─── Navigation guard ────────────────────────────────────────────────────────

export interface NavigationGuardOptions {
  requireAuth?: boolean;
  loginRoute?: string;
  forbiddenRoute?: string;
  /** Route name of the layout route (default: "app-layout") */
  layoutName?: string;
}

// ─── Messages / Toast ────────────────────────────────────────────────────────

export interface ToastMessage {
  severity: "success" | "info" | "warn" | "error";
  summary: string;
  detail: string;
  life?: number;
}

// ─── EafClasses (class overrides) ───────────────────────────────────────────

export type {
  EafClasses,
  AuthorizedLayoutClasses,
  SidebarClasses,
  HeaderClasses,
  FooterClasses,
  MenuClasses,
  UnauthorizedLayoutClasses,
  UiClasses,
  UiCardClasses,
} from "./eaf-classes";

// ─── App Config ──────────────────────────────────────────────────────────────

export interface EafAreaConfig {
  /** Optional custom logo component */
  logo?: EafLogo;
}

export interface EafMenuConfig {
  /** Scrolls the sidebar to put the active item in its middle when it changes, and when the app opens. Off by default. */
  scrollToActiveItem?: boolean;
}

export interface EafAuthorizedAreaConfig extends EafAreaConfig {
  /** The sidebar's main menu */
  menu?: EafMenuConfig;
}

export interface AppConfig {
  name: string;
  /** Shown at the bottom of the account menu */
  version: string;
  /** Shown under `version`, hidden while undefined. A ref or getter when it is known only after an API response */
  apiVersion?: MaybeRefOrGetter<string | undefined>;
  environment?: string;
  /** Settings for the authenticated area (sidebar, header) */
  authorized?: EafAuthorizedAreaConfig;
  /** Settings for public pages (login, password recovery) */
  unauthorized?: EafAreaConfig;
  /** Optional CSS class overrides for shell elements */
  classes?: EafClasses;
  /** Primary colors selectable in the theme picker */
  theme?: EafThemeConfig;
  /** Options of the password pages (minimum length, redirect after a reset) */
  auth?: EafAuthConfig;
}

export type { EafLogo } from "./eaf-logo";

// ─── I18n Config ──────────────────────────────────────────────────────────────

export type { I18nConfig, Language } from "./i18n";

// ─── AI Chat ─────────────────────────────────────────────────────────────────

/** An AI chat tool for users with at least one of `permissions` - every user when there are none, as with menu items */
export interface EafAiToolConfig extends EafAiTool {
  permissions?: Permission[];
}

export type {
  AiConversation,
  AiModel,
  AiChatMessage,
  AiClientTool,
  AiToolCall,
  AiToolResult,
  AiChatReply,
} from "@eappflow/ui-shell-components";

// ─── Validation ──────────────────────────────────────────────────────────────

export interface ValidationMessage {
  message: string;
  validationErrors: string[];
  severity?: "error" | "warn" | "info" | "success";
}

// ─── Re-exports from core ────────────────────────────────────────────────────
