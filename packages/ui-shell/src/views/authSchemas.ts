import { z } from "zod";
import type { ScopedT } from "../composables/createScopedI18n";

// The messages are functions, so they follow a language change

export const loginSchema = z.object({
  login: z.string().min(1),
  password: z.string().min(1),
});

export const createRestorePasswordSchema = (t: ScopedT) =>
  z.object({
    email: z.string().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, {
      error: () =>
        t(
          "eaf.auth.validation.emailInvalid",
          "Enter a valid email address.",
          "Podaj poprawny adres e-mail.",
        ),
    }),
  });

const newPasswordField = (t: ScopedT, minLength: number) =>
  z.string().min(minLength, {
    error: () =>
      t(
        "eaf.auth.validation.passwordTooShort",
        "Password must be at least {min} characters",
        "Hasło musi mieć co najmniej {min} znaków",
        { min: minLength },
      ),
  });

const confirmMatches = (t: ScopedT) => ({
  error: () =>
    t(
      "eaf.auth.validation.passwordsMismatch",
      "Passwords do not match",
      "Hasła nie są takie same",
    ),
  path: ["confirmPassword"],
});

export const createRecoverPasswordSchema = (t: ScopedT, minLength: number) =>
  z
    .object({
      newPassword: newPasswordField(t, minLength),
      confirmPassword: z.string().min(1),
    })
    .refine(
      (form) => form.newPassword === form.confirmPassword,
      confirmMatches(t),
    );

export const createChangePasswordSchema = (t: ScopedT, minLength: number) =>
  z
    .object({
      currentPassword: z.string().min(1),
      newPassword: newPasswordField(t, minLength),
      confirmPassword: z.string().min(1),
    })
    .refine(
      (form) => form.newPassword === form.confirmPassword,
      confirmMatches(t),
    )
    .refine((form) => form.currentPassword !== form.newPassword, {
      error: () =>
        t(
          "eaf.auth.validation.passwordUnchanged",
          "New password must be different from current password",
          "Nowe hasło musi się różnić od obecnego",
        ),
      path: ["newPassword"],
    });
