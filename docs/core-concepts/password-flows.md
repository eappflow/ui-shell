# Password flows

The shell ships the pages around passwords. The host only provides the calls
(`AuthService`) and, if it wants, a few options.

| Page                                 | Route               | `AuthService` call                                                                             |
| ------------------------------------ | ------------------- | ---------------------------------------------------------------------------------------------- |
| Request a reset link                 | `/restore-password` | `requestPasswordReset({ email })`                                                              |
| Set a new password from a link       | `/recover-password` | `validatePasswordResetToken(token)` (optional), `confirmPasswordReset({ token, newPassword })` |
| Change the signed-in user's password | `/change-password`  | `changePassword({ currentPassword, newPassword })`                                             |

::: warning Change password needs `changePassword`
The change-password page calls `AuthService.changePassword` and shows the
error it throws; it no longer pretends to succeed. A host that did not
implement it (the default one throws) now sees an error there.
:::

## Options

```ts
app.use(EAppFlowUIShell, {
  appConfig: {
    name: "My app",
    version: "1.0.0",
    auth: {
      password: { minLength: 8 }, // default 6
      passwordReset: { redirectToLoginOnSuccess: true }, // default false
    },
  },
  // ...
});
```

- `auth.password.minLength` - the shortest password the change and recover
  forms accept on the client (the hint and the tips follow). The server still
  has the last word: its errors show under the field.
- `auth.passwordReset.redirectToLoginOnSuccess` - after the password is set,
  go to the login page, which shows a success notice, instead of a success
  panel on the recover page. The notice travels in the router's history state
  (not in the URL) and is shown once: it is lost if the login page is
  re-created (for example reloaded or redirected by a guard) before it was
  shown.

## The link's token

The recover page takes the token from either

- the fragment: `/recover-password#token=<token>` - preferred, because a
  fragment is never sent to a server nor in a `Referer`. The shell removes it
  from the address bar as soon as it has read it, so reloading the page
  afterwards shows the "missing token" panel and the user needs the link again;
- the path: `/recover-password/<token>` (as before).

## Telling a dead link at once

Implement the optional `validatePasswordResetToken` to check the token when the page
opens, without using it:

```ts
const authService: AuthService = {
  // ...
  async validatePasswordResetToken(token) {
    const { data } = await api.post("/auth/check-password-token", { token });
    return {
      state: data.status, // "valid" | "invalid" | "expired" | "used"
      purpose: data.purpose, // "invitation" | "reset"
      username: data.username,
      expiresAt: data.expiresAt, // ISO 8601
    };
  },
};
```

| `state`                      | The page shows                                                         |
| ---------------------------- | ---------------------------------------------------------------------- |
| `valid`                      | The form                                                               |
| `invalid`, `expired`, `used` | A panel with its own message, "Request a new link" and "Back to login" |

For a `valid` token, the rest of the answer is optional:

- `purpose: "invitation"` - "Set your password" wording instead of "Reset
  your password";
- `username` - "Account: ..." on the page;
- `expiresAt` - "This link is valid until ..." (in the user's language).

Without the hook, or when it throws (e.g. the network is down), the page just
shows the form, and the server still rejects a dead token on submit: its error
shows in the form's summary.

## Texts

All the texts are written inline in the views, in English and Polish, under an
`eaf.auth.*` key; a host replaces any of them with that key, see
[Changing the shell's texts](./translations.md#changing-the-shell-s-texts).
