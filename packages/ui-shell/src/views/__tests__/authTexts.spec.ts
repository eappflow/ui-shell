import { describe, expect, it } from "vitest";
import type { Composer } from "vue-i18n";
import en from "../../locales/en.json";
import pl from "../../locales/pl.json";
import { createEafI18n } from "../../composables/createEafI18n";

// The text of every source file of the shell but the tests
const sources = import.meta.glob("../../**/*.{vue,ts}", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** "eaf.auth.a.b" paths of every string in `value` */
function leafPaths(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") return [prefix];
  return Object.entries(value as object).flatMap(([key, child]) =>
    leafPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("the shell's auth texts", () => {
  const enKeys = leafPaths(en.eaf, "eaf");

  it("have the same keys in English and Polish", () => {
    expect(leafPaths(pl.eaf, "eaf").sort()).toEqual([...enKeys].sort());
  });

  it("are all used by the shell, and every used key has a text", () => {
    const used = new Set(
      Object.entries(sources)
        .filter(([file]) => !file.includes("__tests__"))
        .flatMap(([, text]) =>
          [...text.matchAll(/["'`](eaf\.auth\.[\w.]+)["'`]/g)].map(
            (match) => match[1],
          ),
        ),
    );

    const unused = enKeys.filter((key) => !used.has(key));
    const missing = [...used].filter((key) => !enKeys.includes(key));

    expect(unused).toEqual([]);
    expect(missing).toEqual([]);
  });

  it("can be overridden key by key from the host's i18n messages", () => {
    const { i18n } = createEafI18n([], {
      defaultLanguage: "en",
      supportedLanguages: [{ localeCode: "en", displayName: "English" }],
      messages: {
        en: {
          eaf: { auth: { login: { forgotPassword: "Forgot password?" } } },
        },
      },
    });
    const { t, locale } = i18n.global as unknown as Composer;
    locale.value = "en";

    expect(t("eaf.auth.login.forgotPassword")).toBe("Forgot password?");
    // The rest of the namespace stays the shell's
    expect(t("eaf.auth.restorePassword.title")).toBe("Reset Password");
  });
});
