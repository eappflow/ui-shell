import { describe, expect, it } from "vitest";
import { resolveAuthConfig } from "../useEafAuthConfig";

describe("resolveAuthConfig", () => {
  it("keeps today's behaviour when the host configures nothing", () => {
    expect(resolveAuthConfig(undefined)).toEqual({
      minPasswordLength: 6,
      redirectToLoginOnReset: false,
    });
    expect(resolveAuthConfig({})).toEqual({
      minPasswordLength: 6,
      redirectToLoginOnReset: false,
    });
  });

  it("takes what the host configures", () => {
    expect(
      resolveAuthConfig({
        password: { minLength: 8 },
        passwordReset: { redirectToLoginOnSuccess: true },
      }),
    ).toEqual({ minPasswordLength: 8, redirectToLoginOnReset: true });
  });
});
