import { inject } from "vue";
import { APP_CONFIG_KEY } from "../services/interfaces";
import type { EafAuthConfig } from "../types";

/** The options of `AppConfig.auth` with their defaults filled in */
export interface ResolvedAuthConfig {
  /** Shortest password the change/recover forms accept */
  minPasswordLength: number;
  /** Go to the login page (with a notice) after a password is set, instead of a success panel */
  redirectToLoginOnReset: boolean;
}

const DEFAULT_MIN_PASSWORD_LENGTH = 6;

/** Resolves `AppConfig.auth` (see {@link ResolvedAuthConfig}); with no config, today's defaults apply */
export function resolveAuthConfig(auth?: EafAuthConfig): ResolvedAuthConfig {
  return {
    minPasswordLength: auth?.password?.minLength ?? DEFAULT_MIN_PASSWORD_LENGTH,
    redirectToLoginOnReset:
      auth?.passwordReset?.redirectToLoginOnSuccess ?? false,
  };
}

/** The auth options the host gave in `appConfig.auth`, with defaults - for the password views */
export function useEafAuthConfig(): ResolvedAuthConfig {
  return resolveAuthConfig(inject(APP_CONFIG_KEY, undefined)?.auth);
}
