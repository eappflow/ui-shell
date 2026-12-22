import { useI18n, type UseI18nOptions, type Composer } from "vue-i18n";

type Messages = UseI18nOptions["messages"];

/**
 * Translate function returned by {@link useScopedI18n}.
 *
 * Two call signatures are supported — key-only lookup and inline fallbacks.
 */
export interface ScopedT {
  /**
   * Translate a key defined in the locale message files.
   *
   * @param key    Dot-notation message key, e.g. `"login.title"`
   * @param params Optional interpolation values, e.g. `{ count: 3 }`
   *
   * @example
   * t("login.title")
   * t("users_count", { count: users.length })
   */
  (key: string, params?: Record<string, any>): string;

  /**
   * Translate with per-locale inline fallback strings.
   *
   * The fallback is returned when the key is absent from the locale files,
   * so translations can live directly in the component without a JSON entry.
   * A key defined in the host's `i18nConfig.messages` wins over the fallback.
   *
   * @param key        Message key (dot-notation)
   * @param enFallback English fallback string, or interpolation params object
   * @param plFallback Polish fallback string
   * @param params     Optional interpolation values
   *
   * @example
   * t("save_btn", "Save", "Zapisz")
   * t("items_count", "{count} items", "{count} elementów", { count: n })
   */
  (
    key: string,
    enFallback: string | Record<string, any>,
    plFallback: string,
    params?: Record<string, any>,
  ): string;
}

/**
 * Composable returned by {@link createScopedI18n} - named so consumers that
 * build with `declaration`/composite project references (e.g. `vue-tsc -b`)
 * get a portable type reference instead of an inline `Omit<Composer, ...>`
 * instantiation, which TS can't re-print across a package boundary (TS2883).
 */
export type ScopedI18nComposer = { t: ScopedT } & Omit<Composer, "t" | "te">;

/**
 * Factory that creates a `useScopedI18n` composable pre-loaded with the
 * given locale message maps.
 *
 * Call once per package or feature boundary to bind a fixed set of
 * translations to a composable, then export the result:
 *
 * @example
 * // src/i18n.ts
 * export const useScopedI18n = createScopedI18n({ en, pl });
 *
 * // inside a component
 * const { t } = useScopedI18n();
 */
export function createScopedI18n(messages: Messages): () => ScopedI18nComposer {
  /**
   * Vue composable that exposes `{ t }` for scoped translations.
   *
   * The active locale follows the global vue-i18n locale — change it via
   * `useI18n({ useScope: "global" })`.
   *
   * **Key lookup** (message must exist in the locale file):
   * ```ts
   * t("login.title")
   * t("users_count", { count: users.length })
   * ```
   *
   * **Inline fallback** (no JSON entry required):
   * ```ts
   * t("save_btn", "Save", "Zapisz")
   * t("items_count", "{count} items", "{count} elementów", { count: n })
   * ```
   */
  return function useScopedI18n(): ScopedI18nComposer {
    const composer = useI18n({
      messages: messages,
      inheritLocale: true,
    });
    // With texts inline, a key the locale files don't hold is the expected case - warning about it
    // meant two console warnings per call in dev, thousands per page. A key looked up with no
    // inline text still warns: the global messages it falls back to report it missing.
    composer.missingWarn = false;
    composer.fallbackWarn = false;
    const { locale, t, te, ...rest } = composer;

    const tWithFallbacks = (
      key: string,
      enFallback: string,
      plFallback: string,
      params?: Record<string, any>,
    ) => {
      if (locale.value === "en" && !te(key)) {
        return t(key, params ?? {}, enFallback);
      }

      if (locale.value === "pl" && !te(key)) {
        return t(key, params ?? {}, plFallback);
      }

      return t(key, params ?? {});
    };

    const scopedT: ScopedT = (
      key: string,
      second?: string | Record<string, any>,
      third?: string,
      params?: Record<string, any>,
    ) => {
      if (typeof second === "string" && typeof third === "string") {
        return tWithFallbacks(key, second, third, params);
      }
      if (typeof second === "object") {
        return t(key, second);
      }
      return t(key);
    };

    return { t: scopedT, locale, ...rest };
  };
}
