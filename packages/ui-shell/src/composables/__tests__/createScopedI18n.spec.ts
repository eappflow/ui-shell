import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import { createI18n } from "vue-i18n";

import { createScopedI18n, type ScopedT } from "../createScopedI18n";

const useScopedI18n = createScopedI18n({
  en: { saved: "Saved" },
  pl: { saved: "Zapisano" },
});

function translate(run: (t: ScopedT) => string): string {
  let text = "";
  mount(
    defineComponent({
      setup() {
        text = run(useScopedI18n().t);
        return () => h("div");
      },
    }),
    {
      global: {
        plugins: [
          createI18n({
            legacy: false,
            locale: "pl",
            messages: { en: {}, pl: {} },
          }),
        ],
      },
    },
  );
  return text;
}

function captureIntlifyWarnings(): string[] {
  const warnings: string[] = [];
  vi.spyOn(console, "warn").mockImplementation((message: unknown) => {
    if (String(message).startsWith("[intlify]")) warnings.push(String(message));
  });
  return warnings;
}

describe("createScopedI18n", () => {
  afterEach(() => vi.restoreAllMocks());

  it("gives the inline text for a key the locale files don't hold, without a warning", () => {
    const warnings = captureIntlifyWarnings();

    expect(translate((t) => t("add", "Add", "Dodaj"))).toBe("Dodaj");
    expect(
      translate((t) => t("count", "{n} items", "{n} elementów", { n: 3 })),
    ).toBe("3 elementów");
    expect(warnings).toEqual([]);
  });

  it("still warns about a missing key given no inline text", () => {
    const warnings = captureIntlifyWarnings();

    translate((t) => t("nowhere"));

    expect(warnings.length).toBeGreaterThan(0);
  });

  it("prefers the locale files over the inline text", () => {
    expect(translate((t) => t("saved", "Saved!", "Zapisane!"))).toBe(
      "Zapisano",
    );
  });
});
