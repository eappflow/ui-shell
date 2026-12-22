import { afterEach, describe, expect, it, vi } from "vitest";
import { flushPromises, type VueWrapper } from "@vue/test-utils";
import RecoverPasswordView from "../RecoverPasswordView.vue";
import type { PasswordResetTokenStatus } from "../../types";
import {
  createAuthServiceMock,
  fillField,
  mountAuthView,
  validationError,
} from "./mountAuthView";

let wrapper: VueWrapper | undefined;
afterEach(() => wrapper?.unmount());

type Options = Parameters<typeof mountAuthView>[1];

async function open(options: Options = {}) {
  const mounted = await mountAuthView(RecoverPasswordView, options);
  wrapper = mounted.wrapper;
  return mounted;
}

const withStatus = (status: PasswordResetTokenStatus) =>
  createAuthServiceMock({
    validatePasswordResetToken: vi.fn(async () => status),
  });

async function submit(w: VueWrapper, password = "new-secret") {
  await fillField(w, "newPassword", password);
  await fillField(w, "confirmPassword", password);
  await w.find("form").trigger("submit");
  await flushPromises();
}

const testId = (w: VueWrapper, id: string) => w.find(`[data-testid="${id}"]`);

describe("RecoverPasswordView token", () => {
  it("reads the token from the path parameter", async () => {
    const authService = createAuthServiceMock();
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
    });

    await submit(w);

    expect(authService.confirmPasswordReset).toHaveBeenCalledWith({
      token: "abc",
      newPassword: "new-secret",
    });
  });

  it("reads the token from #token= and takes the fragment off the address", async () => {
    const authService = createAuthServiceMock();
    const { wrapper: w, router } = await open({
      authService,
      url: "/recover-password#token=frag-token_1",
    });

    expect(router.currentRoute.value.hash).toBe("");
    expect(router.currentRoute.value.path).toBe("/recover-password");
    await submit(w);

    expect(authService.confirmPasswordReset).toHaveBeenCalledWith({
      token: "frag-token_1",
      newPassword: "new-secret",
    });
  });

  it("decodes a #token= value only once, so an encoded + stays a +", async () => {
    const authService = createAuthServiceMock();
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password#token=t%2Bken",
    });

    await submit(w);

    expect(authService.confirmPasswordReset).toHaveBeenCalledWith({
      token: "t+ken",
      newPassword: "new-secret",
    });
  });

  it("shows the missing-token panel with a way to request a new link", async () => {
    const { wrapper: w, router } = await open({ url: "/recover-password" });

    expect(testId(w, "recover-token-missing").text()).toContain(
      "Invalid or missing reset token",
    );
    expect(testId(w, "recover-form").exists()).toBe(false);
    await testId(w, "recover-request-new").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/restore-password");
  });
});

describe("RecoverPasswordView token check", () => {
  it("shows a loading state until the check answers", async () => {
    let answer!: (status: PasswordResetTokenStatus) => void;
    const authService = createAuthServiceMock({
      validatePasswordResetToken: () =>
        new Promise((resolve) => (answer = resolve)),
    });
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
    });

    expect(testId(w, "recover-loading").exists()).toBe(true);
    expect(testId(w, "recover-form").exists()).toBe(false);

    answer({ state: "valid" });
    await flushPromises();

    expect(testId(w, "recover-loading").exists()).toBe(false);
    expect(testId(w, "recover-form").exists()).toBe(true);
  });

  it.each([
    ["invalid", "This link is not valid"],
    ["expired", "This link has expired"],
    ["used", "This link has already been used"],
  ] as const)("shows the %s panel instead of the form", async (state, text) => {
    const authService = withStatus({ state });
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
    });

    expect(testId(w, `recover-token-${state}`).text()).toContain(text);
    expect(testId(w, "recover-form").exists()).toBe(false);
    expect(testId(w, "recover-request-new").exists()).toBe(true);
  });

  it("treats a state the shell does not know as an invalid link", async () => {
    const authService = withStatus({ state: "revoked" as never });
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
    });

    expect(testId(w, "recover-token-invalid").exists()).toBe(true);
    expect(testId(w, "recover-form").exists()).toBe(false);
  });

  it("announces the loading state politely", async () => {
    const authService = createAuthServiceMock({
      validatePasswordResetToken: () => new Promise(() => {}),
    });
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
    });

    const loading = testId(w, "recover-loading");
    expect(loading.attributes("role")).toBe("status");
    expect(loading.attributes("aria-live")).toBe("polite");
  });

  it("shows the form when the host has no validatePasswordResetToken", async () => {
    const { wrapper: w } = await open({ url: "/recover-password/abc" });

    expect(testId(w, "recover-form").exists()).toBe(true);
    expect(testId(w, "recover-title").text()).toBe("Reset Your Password");
  });

  it("shows the form when the check fails", async () => {
    const authService = createAuthServiceMock({
      validatePasswordResetToken: async () => {
        throw new Error("network down");
      },
    });
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
    });

    expect(testId(w, "recover-form").exists()).toBe(true);
  });

  it("uses invitation wording and shows the account and the expiry for an invitation", async () => {
    const authService = withStatus({
      state: "valid",
      purpose: "invitation",
      username: "jan.kowalski",
      expiresAt: "2030-01-15T12:30:00Z",
    });
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
    });

    expect(testId(w, "recover-title").text()).toBe("Set Your Password");
    expect(testId(w, "recover-submit").text()).toBe("Set Password");
    expect(testId(w, "recover-account").text()).toBe("Account: jan.kowalski");
    expect(testId(w, "recover-valid-until").text()).toMatch(
      /^This link is valid until .*2030/,
    );
  });

  it("keeps the reset wording for a reset", async () => {
    const authService = withStatus({ state: "valid", purpose: "reset" });
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
    });

    expect(testId(w, "recover-title").text()).toBe("Reset Your Password");
    expect(testId(w, "recover-account").exists()).toBe(false);
    expect(testId(w, "recover-valid-until").exists()).toBe(false);
  });
});

describe("RecoverPasswordView on a new link in the same instance", () => {
  it("checks the new token again and submits it, not the old one", async () => {
    const validatePasswordResetToken = vi.fn(async (token: string) => ({
      state: token === "old" ? ("used" as const) : ("valid" as const),
    }));
    const authService = createAuthServiceMock({ validatePasswordResetToken });
    const { wrapper: w, router } = await open({
      authService,
      url: "/recover-password/old",
    });
    expect(testId(w, "recover-token-used").exists()).toBe(true);

    await router.push("/recover-password/new");
    await flushPromises();

    expect(validatePasswordResetToken).toHaveBeenLastCalledWith("new");
    expect(testId(w, "recover-form").exists()).toBe(true);
    await submit(w);
    expect(authService.confirmPasswordReset).toHaveBeenCalledWith({
      token: "new",
      newPassword: "new-secret",
    });
  });

  it("reads a #token= link too, strips it, and keeps the token afterwards", async () => {
    const authService = createAuthServiceMock();
    const { wrapper: w, router } = await open({
      authService,
      url: "/recover-password/old",
    });

    await router.push("/recover-password#token=frag");
    await flushPromises();

    expect(router.currentRoute.value.hash).toBe("");
    expect(testId(w, "recover-token-missing").exists()).toBe(false);
    await submit(w);
    expect(authService.confirmPasswordReset).toHaveBeenCalledWith({
      token: "frag",
      newPassword: "new-secret",
    });
  });

  it("drops the success panel and the typed passwords", async () => {
    const { wrapper: w, router } = await open({
      url: "/recover-password/one",
    });
    await submit(w);
    expect(testId(w, "recover-success").exists()).toBe(true);

    await router.push("/recover-password/two");
    await flushPromises();

    expect(testId(w, "recover-success").exists()).toBe(false);
    expect(testId(w, "recover-form").exists()).toBe(true);
    const input = w.find('[data-testid="newPassword"] input');
    expect((input.element as HTMLInputElement).value).toBe("");
  });

  it("shows the missing-token panel when the link has no token any more", async () => {
    const { wrapper: w, router } = await open({
      url: "/recover-password/one",
    });

    await router.push("/recover-password");
    await flushPromises();

    expect(testId(w, "recover-token-missing").exists()).toBe(true);
  });

  it("ignores the answer of a check for a link that was replaced meanwhile", async () => {
    const answers: Record<string, (s: PasswordResetTokenStatus) => void> = {};
    const authService = createAuthServiceMock({
      validatePasswordResetToken: (token: string) =>
        new Promise((resolve) => (answers[token] = resolve)),
    });
    const { wrapper: w, router } = await open({
      authService,
      url: "/recover-password/one",
    });
    await router.push("/recover-password/two");
    await flushPromises();

    answers.two({ state: "valid" });
    await flushPromises();
    answers.one({ state: "used" });
    await flushPromises();

    expect(testId(w, "recover-form").exists()).toBe(true);
    expect(testId(w, "recover-token-used").exists()).toBe(false);
  });
});

describe("RecoverPasswordView submit", () => {
  it("shows the success panel by default", async () => {
    const { wrapper: w, router } = await open({
      url: "/recover-password/abc",
    });

    await submit(w);

    expect(testId(w, "recover-success").text()).toContain(
      "Your password has been successfully reset!",
    );
    expect(router.currentRoute.value.path).toBe("/recover-password/abc");
  });

  it("goes to the login page when the host asked for it", async () => {
    const { wrapper: w, router } = await open({
      url: "/recover-password/abc",
      appConfig: {
        auth: { passwordReset: { redirectToLoginOnSuccess: true } },
      },
    });

    await submit(w);

    expect(router.currentRoute.value.name).toBe("login");
    expect(testId(w, "recover-success").exists()).toBe(false);
  });

  it("passes which notice the login page shows: set for an invitation, changed for a reset", async () => {
    const options = {
      url: "/recover-password/abc",
      appConfig: {
        auth: { passwordReset: { redirectToLoginOnSuccess: true } },
      },
      webHistory: true,
    };
    const invitation = await open({
      ...options,
      authService: withStatus({ state: "valid", purpose: "invitation" }),
    });
    await submit(invitation.wrapper);
    expect(window.history.state.eafAuthNotice).toBe("passwordSet");
    invitation.wrapper.unmount();

    const reset = await open({
      ...options,
      authService: withStatus({ state: "valid", purpose: "reset" }),
    });
    await submit(reset.wrapper);
    expect(window.history.state.eafAuthNotice).toBe("passwordReset");
  });

  it("shows a token error of the server in the summary and stays on the form", async () => {
    const authService = createAuthServiceMock({
      confirmPasswordReset: async () => {
        throw validationError({ "": ["This link has expired"] });
      },
    });
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
    });

    await submit(w);

    expect(testId(w, "form-validation-summary").text()).toContain(
      "This link has expired",
    );
    expect(testId(w, "recover-form").exists()).toBe(true);
    expect(testId(w, "recover-success").exists()).toBe(false);
  });

  it("shows a password rule of the server under the password field", async () => {
    const authService = createAuthServiceMock({
      confirmPasswordReset: async () => {
        throw validationError({ newPassword: ["Too common"] });
      },
    });
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
    });

    await submit(w);

    expect(testId(w, "newPassword-error").text()).toBe("Too common");
  });

  it("blocks a password under the configured minimum and a mismatch on the client", async () => {
    const authService = createAuthServiceMock();
    const { wrapper: w } = await open({
      authService,
      url: "/recover-password/abc",
      appConfig: { auth: { password: { minLength: 8 } } },
    });

    await submit(w, "1234567");
    expect(testId(w, "newPassword-error").text()).toBe(
      "Password must be at least 8 characters",
    );
    expect(w.text()).toContain("Minimum 8 characters required");

    await fillField(w, "newPassword", "12345678");
    await fillField(w, "confirmPassword", "123456789");
    await w.find("form").trigger("submit");
    await flushPromises();
    expect(testId(w, "confirmPassword-error").text()).toBe(
      "Passwords do not match",
    );
    expect(authService.confirmPasswordReset).not.toHaveBeenCalled();
  });
});
