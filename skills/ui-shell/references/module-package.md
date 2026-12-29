# A module as a workspace package

The package ships its source. The host imports `src/index.ts` and its Vite compiles it, so there is no build step. If the app already has module packages, copy their config instead of this one.

```
modules/orders/
├── src/
│   ├── composables/i18n.ts
│   ├── locales/en.json, pl.json
│   ├── style/index.css
│   ├── views/OrdersView.vue
│   ├── env.d.ts
│   └── index.ts
├── package.json
└── tsconfig.json
```

## Steps

1. Check that `pnpm-workspace.yaml` includes the folder (e.g. `modules/*`).

2. `package.json`. Match the versions to the host's:

   ```json
   {
     "name": "@my-app/orders",
     "version": "0.1.0",
     "private": true,
     "type": "module",
     "types": "./src/index.ts",
     "exports": {
       ".": "./src/index.ts",
       "./style": "./src/style/index.css"
     },
     "scripts": { "type-check": "vue-tsc --noEmit" },
     "peerDependencies": {
       "@eappflow/ui-shell": "*",
       "vue": "^3.5.0 || ^4.0.0",
       "vue-router": "^4.5.0 || ^5.1.0"
     }
   }
   ```

   Add what the module imports or runs (`@eappflow/ui-shell`, `primevue`, `vue`, `vue-router`, `vue-tsc`, `typescript`) to `devDependencies`. With forms, also add `@eappflow/ui-shell-components` and `zod` to both lists. The shell, Vue and PrimeVue must be the host's copy, never a second one.

3. `tsconfig.json`. The base config needs `"resolveJsonModule": true`:

   ```json
   {
     "extends": "../../tsconfig.base.json",
     "include": ["src/**/*.ts", "src/**/*.vue", "src/**/*.json"]
   }
   ```

4. `src/env.d.ts`:

   ```ts
   /// <reference types="vite/client" />

   declare module "*.vue" {
     import type { DefineComponent } from "vue";
     const component: DefineComponent<object, object, unknown>;
     export default component;
   }
   ```

5. `src/style/index.css`. It only tells the host's Tailwind to scan the module. Don't import `tailwindcss`, `tailwindcss-primeui` or `primeicons` here:

   ```css
   @source "../";
   ```

6. In the host: add `"@my-app/orders": "workspace:*"` to its dependencies, run `pnpm install`, import the styles after the shell's, and register the module in `main.ts`.

   ```css
   @import "@eappflow/ui-shell/style";
   @import "@my-app/orders/style";
   ```

## Publishing to npm

Then the package needs a Vite library build. Copy it from [modules/diagnostics](https://github.com/eappflow/ui-shell/tree/main/modules/diagnostics). `external` must include `/^primevue\/.*/`, or PrimeVue gets bundled, its components are registered twice and lose their styles.

## When something is off

- **Route not found**: a path in `routes` starts with `/`.
- **No styles**: the host does not import the module's `/style`, or imports it before Tailwind.
- **PrimeVue without styles or registered twice**: the module bundles its own copy.
