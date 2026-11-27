/**
 * Abstract service interfaces for Dependency Injection.
 *
 * The ui-shell package defines these interfaces; host applications
 * provide concrete implementations (real or fake) at bootstrap time.
 *
 * This follows the Dependency Inversion Principle:
 *   High-level modules (stores, components) depend on abstractions
 *   (these interfaces), not on concrete implementations.
 */

import type {
  User,
  LoginRequest,
  AuthResult,
  RefreshRequest,
  LogoutRequest,
  PasswordResetRequest,
  PasswordResetConfirm,
  ChangePasswordRequest,
  PasswordResetTokenStatus,
  ThemeSettings,
  AppConfig,
  MicrosoftSSOLoginRequest,
  GoogleSSOLoginRequest,
  I18nConfig,
} from "../types";
import type { EafMenuModule } from "../types";
import type { InjectionKey } from "vue";
import * as msal from "@azure/msal-browser";

// ─── Auth Service ────────────────────────────────────────────────────────────

export interface AuthService {
  /**
   * Which transport the backend uses.
   *
   * - omitted / `"token"` — `login` resolves with an access token, which the
   *   shell keeps in `localStorage` and sends as a header (host's HTTP client).
   * - `"session"` — the backend keeps the session itself (e.g. an HttpOnly
   *   cookie), `login` resolves with nothing, and the shell asks
   *   `getCurrentUser()` on boot instead of looking for a stored token.
   */
  mode?: "token" | "session";

  /**
   * Authenticate user with credentials. Resolves with the access and refresh
   * tokens in `token` mode, or with nothing in `session` mode.
   */
  login(request: LoginRequest): Promise<AuthResult | void>;

  /**
   * Exchange the refresh token for a new pair; the one sent stops working.
   * `token` mode only - the shell calls it from `refreshAccessToken()`.
   */
  refresh?(request: RefreshRequest): Promise<AuthResult>;

  /** Logout current user; the refresh token lets the backend end the session. */
  logout(request: LogoutRequest): Promise<void>;

  /** Get current authenticated user data */
  getCurrentUser(): Promise<User>;

  /** Request password reset email */
  requestPasswordReset(request: PasswordResetRequest): Promise<void>;

  /**
   * Optional: tell what a reset/invitation link's token is worth, without
   * using it. When provided, the recover-password page shows an invalid,
   * expired or used link right away (and invitation wording for an
   * invitation); when absent, or when it throws, the page just shows the form.
   */
  validatePasswordResetToken?(token: string): Promise<PasswordResetTokenStatus>;

  /** Confirm password reset with token */
  confirmPasswordReset(request: PasswordResetConfirm): Promise<void>;

  /** Change password for authenticated user */
  changePassword(request: ChangePasswordRequest): Promise<void>;

  /** Link a Microsoft account (already validated via an Entra ID access token) to the current user */
  linkMicrosoftAccount(request: MicrosoftSSOLoginRequest): Promise<void>;
}

/**
 * Convenience subtype for token-based backends: narrower `mode`, a `login`
 * that must resolve with the tokens and a required `refresh`. Assignable to
 * `AuthService`.
 */
export interface TokenAuthService extends AuthService {
  mode?: "token";
  login(request: LoginRequest): Promise<AuthResult>;
  refresh(request: RefreshRequest): Promise<AuthResult>;
}

/**
 * Convenience subtype for session-based backends: narrower `mode` and a `login`
 * that resolves with nothing. Assignable to `AuthService`.
 */
export interface SessionAuthService extends AuthService {
  mode: "session";
  login(request: LoginRequest): Promise<void>;
}

// ─── Microsoft SSO Service ───────────────────────────────────────────────────

export interface MicrosoftSSOService {
  enabled?: boolean;
  config: MicrosoftSSOConfig;
  /**
   * Authenticate user with Microsoft SSO access token. Resolves with the shell's
   * access token, or nothing when the AuthService is in `session` mode.
   */
  login(response: MicrosoftSSOLoginRequest): Promise<AuthResult | void>;
}

export type MicrosoftSSOConfig = Pick<
  msal.Configuration["auth"],
  "clientId" | "authority" | "redirectUri"
> & {
  scopes: Array<string>;
};

// ─── Google SSO Service ──────────────────────────────────────────────────────

/**
 * "Sign in with Google" on the login page, via Google Identity Services. Not
 * provided, or `enabled: false`, hides the button.
 */
export interface GoogleSSOService {
  enabled?: boolean;
  /** OAuth client ID of the Google Cloud project; its authorized JavaScript origins must list the app's */
  clientId: string;
  /**
   * Exchange the Google ID token for the shell's access token. Resolves with
   * nothing when the AuthService is in `session` mode.
   */
  login(request: GoogleSSOLoginRequest): Promise<AuthResult | void>;
}

// ─── Menu Service ────────────────────────────────────────────────────────────

export interface MenuService {
  /** Get menu structure (optionally filtered by permissions) */
  getMenu(): EafMenuModule[];
}

// ─── Theme Service ───────────────────────────────────────────────────────────

export interface ThemeService {
  /** Get saved theme settings (from localStorage or remote) */
  getSettings(): ThemeSettings;

  /** Persist theme settings */
  saveSettings(settings: ThemeSettings): void;

  /** Apply theme to the DOM */
  applyTheme(settings: ThemeSettings): void;
}

// ─── User Preferences Service ────────────────────────────────────────────────

/** What the shell keeps per user */
export interface UserPreferences {
  darkMode?: boolean;
  language?: string;
  /** Paths of the pages pinned to the top of the menu */
  pinnedPages?: string[];
}

export interface UserPreferencesService {
  /** Read once the user is known: on login, or when the session is restored */
  get(): UserPreferences | Promise<UserPreferences>;
  /** After every change: the whole object, to keep. Calls come one at a time. */
  save(preferences: UserPreferences): void | Promise<void>;
}

// ─── AI Chat Service ─────────────────────────────────────────────────────────

/**
 * The AI chat's backend (its shape is `useEafChat`'s, in ui-shell-components).
 * The layout shows the chat, whose tools can fill the forms on screen, once a
 * host app or module provides it under `AI_CHAT_SERVICE_KEY`.
 */
export type { AiChatService } from "@eappflow/ui-shell-components";
export { AI_CHAT_SERVICE_KEY } from "@eappflow/ui-shell-components";

// ─── Injection Keys ──────────────────────────────────────────────────────────

export const AUTH_SERVICE_KEY: InjectionKey<AuthService> =
  Symbol("authService");
export const MENU_SERVICE_KEY: InjectionKey<MenuService> =
  Symbol("menuService");
export const THEME_SERVICE_KEY: InjectionKey<ThemeService> =
  Symbol("themeService");
export const USER_PREFERENCES_SERVICE_KEY: InjectionKey<UserPreferencesService> =
  Symbol("userPreferencesService");
export const MICROSOFT_SSO_SERVICE_KEY: InjectionKey<MicrosoftSSOService> =
  Symbol("microsoftSSOService");
export const GOOGLE_SSO_SERVICE_KEY: InjectionKey<GoogleSSOService> =
  Symbol("googleSSOService");
export const APP_CONFIG_KEY: InjectionKey<AppConfig> = Symbol("appConfig");
export const I18n_CONFIG_KEY: InjectionKey<I18nConfig> = Symbol("i18nConfig");
