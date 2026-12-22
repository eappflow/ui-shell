import { afterEach, describe, expect, it } from "vitest";
import { flushPromises, type VueWrapper } from "@vue/test-utils";
import RestorePasswordView from "../RestorePasswordView.vue";
import {
  createAuthServiceMock,
  fillField,
  mountAuthView,
} from "./mountAuthView";

let wrapper: VueWrapper | undefined;
afterEach(() => wrapper?.unmount());

async function open(options: Parameters<typeof mountAuthView>[1] = {}) {
  const mounted = await mountAuthView(RestorePasswordView, options);
  wrapper = mounted.wrapper;
  return mounted;
}

async function submitEmail(w: VueWrapper, email: string) {
  await fillField(w, "email", email);
  await w.find("form").trigger("submit");
  await flushPromises();
}

describe("RestorePasswordView", () => {
  it("requests the link and answers neutrally, with no word about a lifetime", async () => {
    const authService = createAuthServiceMock();
    const { wrapper: w } = await open({ authService });

    await submitEmail(w, "jan@example.com");

    expect(authService.requestPasswordReset).toHaveBeenCalledWith({
      email: "jan@example.com",
    });
    expect(w.text()).toContain(
      "If an account with this email exists, we have sent a link",
    );
    expect(w.text()).not.toMatch(/expire|2 days/i);
  });

  it("answers in Polish in the Polish locale", async () => {
    const { wrapper: w } = await open({ locale: "pl" });

    await submitEmail(w, "jan@example.com");

    expect(w.text()).toContain("Jeśli konto z tym adresem e-mail istnieje");
    expect(w.text()).not.toMatch(/wygaśnie|2 dni/);
  });

  it("does not send an invalid e-mail", async () => {
    const authService = createAuthServiceMock();
    const { wrapper: w } = await open({ authService });

    await submitEmail(w, "not-an-email");

    expect(authService.requestPasswordReset).not.toHaveBeenCalled();
    expect(w.find('[data-testid="email-error"]').text()).toBe(
      "Enter a valid email address.",
    );
  });
});
