import { describe, expect, it } from "vitest";
import {
  createChangePasswordSchema,
  createRecoverPasswordSchema,
} from "../authSchemas";
import type { ScopedT } from "../../composables/createScopedI18n";

// Echoes the key and params, so the test needs no i18n instance
const t = ((
  key: string,
  _en?: unknown,
  _pl?: unknown,
  params?: Record<string, unknown>,
) => (params ? `${key} ${JSON.stringify(params)}` : key)) as ScopedT;

const messages = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message) ?? [];

describe("createRecoverPasswordSchema", () => {
  const schema = createRecoverPasswordSchema(t, 8);

  it("accepts a password of exactly the minimum length", () => {
    expect(
      schema.safeParse({ newPassword: "12345678", confirmPassword: "12345678" })
        .success,
    ).toBe(true);
  });

  it("rejects one character less, naming the minimum", () => {
    const result = schema.safeParse({
      newPassword: "1234567",
      confirmPassword: "1234567",
    });

    expect(messages(result)).toEqual([
      'eaf.auth.validation.passwordTooShort {"min":8}',
    ]);
  });

  it("rejects a confirmation that differs", () => {
    const result = schema.safeParse({
      newPassword: "12345678",
      confirmPassword: "123456789",
    });

    expect(messages(result)).toEqual(["eaf.auth.validation.passwordsMismatch"]);
  });
});

describe("createChangePasswordSchema", () => {
  const schema = createChangePasswordSchema(t, 6);
  const valid = {
    currentPassword: "old-secret",
    newPassword: "new-secret",
    confirmPassword: "new-secret",
  };

  it("accepts a valid change", () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });

  it("rejects a new password equal to the current one", () => {
    const result = schema.safeParse({
      ...valid,
      newPassword: "old-secret",
      confirmPassword: "old-secret",
    });

    expect(messages(result)).toEqual(["eaf.auth.validation.passwordUnchanged"]);
  });

  it("uses the 6 characters of a host with no setting", () => {
    expect(
      schema.safeParse({
        ...valid,
        newPassword: "12345",
        confirmPassword: "12345",
      }).success,
    ).toBe(false);
    expect(
      schema.safeParse({
        ...valid,
        newPassword: "123456",
        confirmPassword: "123456",
      }).success,
    ).toBe(true);
  });
});
