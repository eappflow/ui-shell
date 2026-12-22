import { useI18n } from "vue-i18n";

/** Translate function for the shell's own `eaf.*` texts */
export type ShellT = (key: string, params?: Record<string, unknown>) => string;

/**
 * Translates the shell's own texts (`eaf.*` keys in `src/locales`).
 *
 * Reads the global messages, which are the shell's locale files deep-merged with
 * the host's `i18nConfig.messages` (host wins) - so a host changes any of these
 * texts by giving the same key. The key is returned for a language without a text.
 */
export function useShellText(): ShellT {
  return useI18n({ useScope: "global" }).t as ShellT;
}
