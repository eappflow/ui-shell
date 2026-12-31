# Getting Started

::: warning Under heavy development
UI Shell is changing fast, and anything may change in any release: the API,
the packages, these docs. Pin exact versions and read the
[changelog](https://github.com/eappflow/ui-shell/blob/main/packages/ui-shell/CHANGELOG.md)
before you update.
:::

UI Shell is a Vue plugin. Your app passes it its modules and services, and the
shell sets up Pinia, the router, i18n, the auth flow and the layout (sidebar,
header, footer).

## Try the demo

```bash
pnpm install
pnpm dev
```

The demo runs on `http://localhost:5173` with a fake auth service, so any login
and password work.

## Install

```bash
pnpm add @eappflow/ui-shell vue primevue @primeuix/themes primeicons
pnpm add -D tailwindcss @tailwindcss/vite tailwindcss-primeui
```

These are the packages your app imports itself (in `main.ts` and
`main.css`). The shell's other peer dependencies (`vue-router`, `vue-i18n`,
`pinia`, `zod`, `@eappflow/ui-shell-components`) are installed for you by
pnpm and npm. Add one to your `package.json` only when your own code imports
it.

Add `tailwindcss()` from `@tailwindcss/vite` to the `plugins` in your
`vite.config.ts`.

## Styles

```css
/* src/assets/main.css */
@import "tailwindcss";
@import "tailwindcss-primeui";
@import "primeicons/primeicons.css";
@custom-variant dark (&:is(.dark, .dark *));

@import "@eappflow/ui-shell/style";
```

## Bootstrap

```ts
// src/main.ts
import "./assets/main.css";

import { createApp } from "vue";
import PrimeVue from "primevue/config";
import Aura from "@primeuix/themes/aura";
import { EAppFlowUIShell } from "@eappflow/ui-shell";

import App from "./App.vue";
import { authService } from "./services/authService";

const app = createApp(App);

app.use(PrimeVue, {
  theme: { preset: Aura, options: { darkModeSelector: ".dark" } },
});

app.use(EAppFlowUIShell, {
  modules: [],
  appConfig: { name: "MyApp", version: "1.0.0" },
  services: { authService },
});

app.mount("#app");
```

```vue
<!-- src/App.vue -->
<template>
  <router-view />
</template>
```

Do not create your own router or Pinia. The plugin does that.

## Auth service

The shell does not talk to your backend. You give it an `AuthService` (login,
logout, current user, password reset). The demo's
[fake service](https://github.com/eappflow/ui-shell/blob/main/apps/demo/src/services/fakeAuthService.ts)
is a good starting point.

Two transports are supported, picked by `AuthService.mode`:

- **`"token"` (default)** — `login()` resolves with `{ accessToken, refreshToken }`.
  The shell keeps both in `localStorage`; your HTTP client sends the access token
  as a header. On a 401 it should `await useAuthStore().refreshAccessToken()` and
  retry the request once - the shell calls `refresh()` (one call across tabs) and
  logs out when that fails. `logout()` receives the refresh token so the backend
  can end the session.
- **`"session"`** — the backend keeps the session itself (e.g. an HttpOnly
  cookie) and `login()` resolves with nothing. The shell never sees a token: on
  boot it asks `getCurrentUser()` whether a session exists. Configure your HTTP
  client to send the cookie (`withCredentials: true`, or same-origin).

In session mode `useAuthStore().accessToken` stays `null` and `isAuthenticated`
is driven by the loaded user, so don't read the token in interceptors.

## Sign in with Google

Give the shell a `GoogleSSOService` and the login page shows Google's button:

```ts
services: {
  authService,
  googleSSOService: {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
    login: ({ credential }) => api.post("/auth/google", { credential }),
  },
},
```

- `clientId` is the OAuth client ID (type "Web application") of your Google
  Cloud project. Add your app's address, e.g. `http://localhost:5173`, to its
  **Authorized JavaScript origins**. Without a `clientId`, or with
  `enabled: false`, there is no button.
- `login` gets `credential`, a Google ID token. Your backend must verify it
  (signature, expiry and that `aud` is your client ID) and find the user by its
  `sub` - an email can change. `login` resolves like `AuthService.login()`: with
  the app's own tokens, or with nothing in session mode.

`EafGoogleSignInButton` shows the same button elsewhere, e.g. on a page where a
signed-in user links their Google account. It only emits the token, what
happens next is up to you:

```vue
<script setup lang="ts">
import { EafGoogleSignInButton } from "@eappflow/ui-shell";
</script>

<template>
  <EafGoogleSignInButton @credential="(credential) => link(credential)" />
</template>
```

It needs `googleSSOService` too, for the `clientId`.

## User preferences

The user's dark mode, language and [pinned pages](../core-concepts/routes-and-menu.md#pinned-pages)
stay in this browser's `localStorage`. To keep them per user, on every device,
give the shell a `UserPreferencesService`:

```ts
services: {
  authService,
  userPreferencesService: {
    get: () => api.get("/me/preferences"), // e.g. { darkMode: true, language: "pl", pinnedPages: ["/orders"] }
    save: (preferences) => api.put("/me/preferences", preferences),
  },
},
```

- `get` is called when the user logs in or the session is restored. The shell
  then applies their dark mode and language.
- `save` gets the whole object after every change, one call at a time. Keys
  your app adds come back untouched. A failed save is not retried by itself:
  the next change sends it along.

## Skills for AI agents

If you write code with an AI agent (Claude Code, Codex, Cursor...), install the
shell's skills in your app. They teach the agent to use the shell's API instead
of making up its own:

```bash
pnpm dlx skills add eappflow/ui-shell
```

- `ui-shell`: modules, routes, menu, permissions, translations, and views with
  PrimeVue.
- `ui-shell-components`: [forms](../core-concepts/forms.md) with `useEafForm`
  and `EafFormItem`, with schemas generated from your OpenAPI spec.

The installer lets you pick one or both.

## Next steps

- [Modules](../core-concepts/modules.md): add routes, menu items and permissions.
- [Forms](../core-concepts/forms.md) and [AI Assistant](../core-concepts/ai-assistant.md).
- See [`apps/demo/src/main.ts`](https://github.com/eappflow/ui-shell/blob/main/apps/demo/src/main.ts)
  for a full setup with i18n, Microsoft SSO and the AI chat.
