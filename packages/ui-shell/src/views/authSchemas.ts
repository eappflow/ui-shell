import { z } from "zod";
import type { ShellT } from "../composables/useShellText";

// The messages are functions, so they follow a language change

export const loginSchema = z.object({
  login: z.string().min(1),
  password: z.string().min(1),
});

export const createRestorePasswordSchema = (t: ShellT) =>
  z.object({
    email: z.string().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, {
      error: () => t("eaf.auth.validation.emailInvalid"),
    }),
  });

const newPasswordField = (t: ShellT, minLength: number) =>
  z.string().min(minLength, {
    error: () => t("eaf.auth.validation.passwordTooShort", { min: minLength }),
  });

const confirmMatches = (t: ShellT) => ({
  error: () => t("eaf.auth.validation.passwordsMismatch"),
  path: ["confirmPassword"],
});

export const createRecoverPasswordSchema = (t: ShellT, minLength: number) =>
  z
    .object({
      newPassword: newPasswordField(t, minLength),
      confirmPassword: z.string().min(1),
    })
    .refine(
      (form) => form.newPassword === form.confirmPassword,
      confirmMatches(t),
    );

export const createChangePasswordSchema = (t: ShellT, minLength: number) =>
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
      error: () => t("eaf.auth.validation.passwordUnchanged"),
      path: ["newPassword"],
    });
