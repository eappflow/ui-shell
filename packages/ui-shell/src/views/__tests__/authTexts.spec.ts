import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, type VueWrapper } from "@vue/test-utils";
import LoginView from "../LoginView.vue";
import RestorePasswordView from "../RestorePasswordView.vue";
import ChangePasswordView from "../ChangePasswordView.vue";
import { fillField, mountAuthView } from "./mountAuthView";

// The shell's auth texts are inline `t(key, en, pl)` calls; a host overrides one by defining its key

let wrapper: VueWrapper | undefined;
beforeEach(() => localStorage.clear());
afterEach(() => {
  wrapper?.unmount();
  vi.restoreAllMocks();
});

async function open(
  view: Parameters<typeof mountAuthView>[0],
  options: Parameters<typeof mountAuthView>[1] = {},
) {
  const mounted = await mountAuthView(view, options);
  wrapper = mounted.wrapper;
  return mounted;
}

describe("the shell's auth texts", () => {
  it("are English in the English locale", async () => {
    const { wrapper: w } = await open(LoginView);

    expect(w.text()).toContain("Recover password");
  });

  it("are Polish in the Polish locale", async () => {
    const { wrapper: w } = await open(LoginView, { locale: "pl" });

    expect(w.text()).toContain("Odzyskaj hasło");
  });

  it("follow a language switch, validation messages too", async () => {
    const { wrapper: w, i18n } = await open(RestorePasswordView);
    await fillField(w, "email", "nope");
    await w.find("form").trigger("submit");
    await flushPromises();
    expect(w.find('[data-testid="email-error"]').text()).toBe(
      "Enter a valid email address.",
    );

    (i18n.global as unknown as { locale: { value: string } }).locale.value =
      "pl";
    await fillField(w, "email", "nope!");
    await w.find("form").trigger("submit");
    await flushPromises();

    expect(w.text()).toContain("Resetuj hasło");
    expect(w.find('[data-testid="email-error"]').text()).toBe(
      "Podaj poprawny adres e-mail.",
    );
  });

  it("fill in {min} in both languages", async () => {
    const en = await open(ChangePasswordView);
    expect(en.wrapper.text()).toContain("Use at least 6 characters");
    en.wrapper.unmount();

    const pl = await open(ChangePasswordView, { locale: "pl" });
    expect(pl.wrapper.text()).toContain("Użyj co najmniej 6 znaków");
  });

  it("can be overridden key by key from the host's i18n messages", async () => {
    const { wrapper: w } = await open(LoginView, {
      messages: {
        en: {
          eaf: { auth: { login: { forgotPassword: "Forgot password?" } } },
        },
      },
    });

    expect(w.text()).toContain("Forgot password?");
    expect(w.text()).not.toContain("Recover password");
  });

  it("override the Polish text only for the locale the host gave", async () => {
    const messages = {
      pl: {
        eaf: { auth: { login: { forgotPassword: "Nie pamiętam hasła" } } },
      },
    };

    const pl = await open(LoginView, { locale: "pl", messages });
    expect(pl.wrapper.text()).toContain("Nie pamiętam hasła");
    pl.wrapper.unmount();

    const en = await open(LoginView, { messages });
    expect(en.wrapper.text()).toContain("Recover password");
  });

  it("do not warn about a missing key", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    await open(RestorePasswordView);
    await open(RestorePasswordView, { locale: "pl" });

    const warned = warn.mock.calls.filter((call) =>
      String(call[0]).includes("eaf.auth"),
    );
    expect(warned).toEqual([]);
  });
});
