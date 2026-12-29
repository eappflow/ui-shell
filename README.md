# UI Shell

[![npm version][npm-version-src]][npm-version-href]
[![npm downloads][npm-downloads-src]][npm-downloads-href]
[![License][license-src]][license-href]
[![Vue][vue-src]][vue-href]

UI Shell is a [Vue](https://vuejs.org) plugin for business applications, built on [PrimeVue](https://primevue.org) and [Tailwind CSS](https://tailwindcss.com). It sets up the login flow, layout, navigation, permissions and theming, and your app adds its pages as modules. It also comes with [Zod](https://zod.dev)-driven forms and an AI assistant that can fill them in.

> [!WARNING]
> UI Shell is under heavy development, and any release may change the API. Pin exact versions and read the [changelog](packages/ui-shell/CHANGELOG.md) before you update.

## Documentation

Visit https://eappflow.github.io/ui-shell/ to explore the documentation.

## Packages

- [`@eappflow/ui-shell`](packages/ui-shell): The Vue plugin with the layout, auth flow, router and navigation.
- [`@eappflow/ui-shell-components`](packages/ui-shell-components): Form, validation and filter components.

## Installation

```bash
pnpm add @eappflow/ui-shell vue primevue @primeuix/themes primeicons
pnpm add -D tailwindcss @tailwindcss/vite tailwindcss-primeui
```

1. Add the Tailwind CSS plugin in your `vite.config.ts`:

```ts
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [vue(), tailwindcss()],
});
```

2. Import the styles in your CSS:

```css
/* src/assets/main.css */
@import "tailwindcss";
@import "tailwindcss-primeui";
@import "primeicons/primeicons.css";
@custom-variant dark (&:is(.dark, .dark *));

@import "@eappflow/ui-shell/style";
```

3. Use the plugin in your `main.ts`. It creates the router and Pinia for you:

```ts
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

`App.vue` only needs a `<router-view />`, and `authService` connects the shell to your backend. Learn more in the [getting started guide](https://eappflow.github.io/ui-shell/guide/getting-started).

## Skills for AI agents

Teach your AI coding agent to use UI Shell:

```bash
pnpm dlx skills add eappflow/ui-shell
```

The skills live in [`skills/`](skills). Update them together with the docs when the API changes.

## License

Licensed under the [MIT license](LICENSE).

<!-- Badges -->

[npm-version-src]: https://img.shields.io/npm/v/@eappflow/ui-shell.svg?style=flat&colorA=18181B&colorB=3B82F6
[npm-version-href]: https://npmjs.com/package/@eappflow/ui-shell
[npm-downloads-src]: https://img.shields.io/npm/dm/@eappflow/ui-shell.svg?style=flat&colorA=18181B&colorB=3B82F6
[npm-downloads-href]: https://npmjs.com/package/@eappflow/ui-shell
[license-src]: https://img.shields.io/github/license/eappflow/ui-shell.svg?style=flat&colorA=18181B&colorB=3B82F6
[license-href]: LICENSE
[vue-src]: https://img.shields.io/badge/Vue-18181B?logo=vuedotjs
[vue-href]: https://vuejs.org
