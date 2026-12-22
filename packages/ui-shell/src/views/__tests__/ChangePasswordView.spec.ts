import { afterEach, describe, expect, it } from "vitest";
import { flushPromises, type VueWrapper } from "@vue/test-utils";
import ChangePasswordView from "../ChangePasswordView.vue";
import {
  createAuthServiceMock,
  fillField,
  mountAuthView,
  validationError,
} from "./mountAuthView";

let wrapper: VueWrapper | undefined;
afterEach(() => wrapper?.unmount());

async function open(options: Parameters<typeof mountAuthView>[1] = {}) {
  const mounted = await mountAuthView(ChangePasswordView, options);
  wrapper = mounted.wrapper;
  return mounted;
}

async function fillAndSubmit(
  w: VueWrapper,
  current = "old-secret",
  next = "new-secret",
  confirm = next,
) {
  await fillField(w, "currentPassword", current);
  await fillField(w, "newPassword", next);
  await fillField(w, "confirmPassword", confirm);
  await w.find("form").trigger("submit");
  await flushPromises();
}

describe("ChangePasswordView", () => {
  it("calls the AuthService with both passwords and shows the success message after it resolved", async () => {
    const authService = createAuthServiceMock();
    const { wrapper: w } = await open({ authService });

    await fillAndSubmit(w);

    expect(authService.changePassword).toHaveBeenCalledWith({
      currentPassword: "old-secret",
      newPassword: "new-secret",
    });
    expect(w.text()).toContain("Your password has been changed successfully!");
  });

  it("drops the success banner when a later attempt fails", async () => {
    let calls = 0;
    const authService = createAuthServiceMock({
      changePassword: async () => {
        if (calls++ > 0) {
          throw validationError({
            currentPassword: ["Current password is wrong"],
          });
        }
      },
    });
    const { wrapper: w } = await open({ authService });

    await fillAndSubmit(w);
    expect(w.find('[data-testid="change-password-success"]').exists()).toBe(
      true,
    );

    await fillAndSubmit(w);

    expect(w.find('[data-testid="currentPassword-error"]').exists()).toBe(true);
    expect(w.find('[data-testid="change-password-success"]').exists()).toBe(
      false,
    );
  });

  it("shows a server error on the current password under its field and no success", async () => {
    const authService = createAuthServiceMock({
      changePassword: async () => {
        throw validationError({
          currentPassword: ["Current password is wrong"],
        });
      },
    });
    const { wrapper: w } = await open({ authService });

    await fillAndSubmit(w);

    expect(w.find('[data-testid="currentPassword-error"]').text()).toBe(
      "Current password is wrong",
    );
    expect(w.text()).not.toContain("changed successfully!");
  });

  it("shows an error of the whole form in the summary", async () => {
    const authService = createAuthServiceMock({
      changePassword: async () => {
        throw validationError({ "": ["This account has no password"] });
      },
    });
    const { wrapper: w } = await open({ authService });

    await fillAndSubmit(w);

    expect(w.find('[data-testid="form-validation-summary"]').text()).toContain(
      "This account has no password",
    );
    expect(w.text()).not.toContain("changed successfully!");
  });

  it("shows no success when the host did not implement changePassword (the default throws)", async () => {
    const authService = createAuthServiceMock({
      changePassword: async () => {
        throw new Error("changePassword is not implemented");
      },
    });
    const { wrapper: w } = await open({ authService });

    await fillAndSubmit(w);

    expect(w.text()).not.toContain("changed successfully!");
  });

  it("does not call the service while the passwords differ", async () => {
    const authService = createAuthServiceMock();
    const { wrapper: w } = await open({ authService });

    await fillAndSubmit(w, "old-secret", "new-secret", "other-secret");

    expect(authService.changePassword).not.toHaveBeenCalled();
    expect(w.find('[data-testid="confirmPassword-error"]').text()).toBe(
      "Passwords do not match",
    );
  });

  it("requires 6 characters by default and the configured minimum otherwise", async () => {
    const byDefault = createAuthServiceMock();
    const first = await open({ authService: byDefault });
    await fillAndSubmit(first.wrapper, "old-secret", "12345");
    expect(byDefault.changePassword).not.toHaveBeenCalled();
    expect(first.wrapper.find('[data-testid="newPassword-error"]').text()).toBe(
      "Password must be at least 6 characters",
    );
    await fillAndSubmit(first.wrapper, "old-secret", "123456");
    expect(byDefault.changePassword).toHaveBeenCalledTimes(1);
    first.wrapper.unmount();

    const strict = createAuthServiceMock();
    const second = await open({
      authService: strict,
      appConfig: { auth: { password: { minLength: 8 } } },
    });
    await fillAndSubmit(second.wrapper, "old-secret", "1234567");
    expect(strict.changePassword).not.toHaveBeenCalled();
    expect(
      second.wrapper.find('[data-testid="newPassword-error"]').text(),
    ).toBe("Password must be at least 8 characters");
    expect(second.wrapper.text()).toContain("Minimum 8 characters required");
    expect(second.wrapper.text()).toContain("Use at least 8 characters");
    await fillAndSubmit(second.wrapper, "old-secret", "12345678");
    expect(strict.changePassword).toHaveBeenCalledTimes(1);
  });

  it("shows Polish texts in the Polish locale and a host's override of a text", async () => {
    const { wrapper: w } = await open({
      locale: "pl",
      messages: {
        pl: { eaf: { auth: { changePassword: { title: "Zmiana hasła" } } } },
      },
    });

    expect(w.find("h1").text()).toBe("Zmiana hasła");
    expect(w.text()).toContain("Użyj co najmniej 6 znaków");
  });
});
