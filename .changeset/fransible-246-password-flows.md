---
"@eappflow/ui-shell": minor
---

Password pages work end to end and can be tuned by the host, all opt-in except the change-password fix:

- **Behaviour change:** `ChangePasswordView` now calls `AuthService.changePassword` (through the new `useAuthStore().changePassword`) and shows the server's errors under the fields or in the summary. The success message and toast appear only after the call resolved. Before, it only pretended to succeed, so a host that did not implement `changePassword` (the default throws) now sees an error there. Implement `changePassword` in your `AuthService`.
- New `AppConfig.auth` (`EafAuthConfig`): `password.minLength` (default 6, as before) drives the change and recover forms, their hints and tips; `passwordReset.redirectToLoginOnSuccess` (default false) sends the user to the login page with a success notice after a password was set.
- New optional `AuthService.validatePasswordResetToken(token): Promise<PasswordResetTokenStatus>` (`PasswordResetTokenState`, `PasswordResetTokenStatus` exported). The recover-password page shows a loading state, then invalid / expired / used panels with "Request a new link", or the form. `purpose: "invitation"` switches it to "Set your password" wording, `username` and `expiresAt` are shown when given. Without the hook, or when it fails, the page shows the form as before.
- The recover-password token is also read from the URL fragment `#token=...` (and removed from the address bar); the `/recover-password/:token` path keeps working.
- All texts of the password pages (and the login's "Recover password" link) are inline English/Polish texts under `eaf.auth.*` keys, so a host overrides any of them through `i18nConfig.messages`. Previously English-only texts now have Polish too.
- **Default English/Polish texts of the auth views changed** (visible to every consumer that does not override them): the restore page's answer is now neutral ("If an account with this email exists, we have sent a link...") and no longer claims a 2-day lifetime; the recover page no longer says "valid for 2 days" (a validity is shown only when `expiresAt` is given) and says "This link can only be used once."; the recover info and success texts were reworded.
- `RecoverPasswordView` uses `useEafForm` with a Zod schema like the other forms.

See `docs/core-concepts/password-flows.md` and "Changing the shell's texts" in `docs/core-concepts/translations.md`.
