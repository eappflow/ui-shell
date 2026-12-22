import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { VueWrapper } from "@vue/test-utils";
import LoginView from "../LoginView.vue";
import { mountAuthView } from "./mountAuthView";

let wrapper: VueWrapper | undefined;
afterEach(() => wrapper?.unmount());
beforeEach(() => window.history.replaceState({}, ""));

async function openWithState(
  state: Record<string, unknown>,
  options: Parameters<typeof mountAuthView>[1] = {},
) {
  window.history.replaceState(state, "");
  const mounted = await mountAuthView(LoginView, {
    ...options,
    webHistory: true,
  });
  wrapper = mounted.wrapper;
  return mounted.wrapper;
}

const notice = (w: VueWrapper) => w.find('[data-testid="login-notice"]');

describe("LoginView password notice", () => {
  it.each([
    ["passwordSet", "Your password has been set."],
    ["passwordReset", "Your password has been changed."],
  ])("shows the %s notice passed in the history state", async (key, text) => {
    const w = await openWithState({ eafAuthNotice: key });

    expect(notice(w).text()).toContain(text);
  });

  it("shows no notice without one, or with an unknown one", async () => {
    expect(notice(await openWithState({})).exists()).toBe(false);
    wrapper?.unmount();
    expect(notice(await openWithState({ eafAuthNotice: "x" })).exists()).toBe(
      false,
    );
  });

  it("drops the notice from the history entry, so a reload does not show it again", async () => {
    await openWithState({ eafAuthNotice: "passwordSet" });

    expect(window.history.state.eafAuthNotice).toBeUndefined();
  });

  it("shows the notice in the Polish locale", async () => {
    const w = await openWithState(
      { eafAuthNotice: "passwordSet" },
      { locale: "pl" },
    );

    expect(notice(w).text()).toContain("Twoje hasło zostało ustawione.");
  });
});

describe("LoginView forgot-password link", () => {
  it("reads 'Recover password' by default and a host can change it", async () => {
    const byDefault = await openWithState({});
    expect(byDefault.find('a[href="/restore-password"]').text()).toBe(
      "Recover password",
    );
    byDefault.unmount();

    const overridden = await openWithState(
      {},
      {
        messages: {
          en: {
            eaf: { auth: { login: { forgotPassword: "Forgot password?" } } },
          },
        },
      },
    );
    expect(overridden.find('a[href="/restore-password"]').text()).toBe(
      "Forgot password?",
    );
  });
});
