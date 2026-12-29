---
name: ui-shell
description: Work in a Vue app built on @eappflow/ui-shell - add modules, pages, routes, sidebar menu items, permissions and translations, set up the shell, and build views with PrimeVue. Use when creating or editing an EafModule, a view or page, menu or route config, the EAppFlowUIShell setup in main.ts, or any UI in such an app.
---

# @eappflow/ui-shell

A Vue 3 plugin that gives a business app its router, Pinia, i18n, auth, layout (sidebar, header, footer) and theme. The app adds **modules**; each brings its pages, menu items and permissions.

## Rules

1. **A new area of the app is a module**, a new page is a route in an existing one. Look at the app's modules first and follow their shape.
2. **The shell owns the setup.** Don't call `createRouter`, `createPinia` or `createI18n`, and don't build your own sidebar, header, login page or route guards.
3. **Route paths are relative** (`"orders"`), **menu paths absolute** (`"/orders"`). A leading `/` in a route breaks it.
4. **Put the same `permissions` on the route's `meta` and on its menu item.** The menu item only hides the link; the route's `meta.permissions` blocks the page. The backend must still check them.
5. **Build UI from PrimeVue components**, not from hand-styled HTML. Read [references/primevue.md](references/primevue.md) before writing a view.
6. **Forms use `useEafForm` + `EafFormItem`** from `@eappflow/ui-shell-components`. Follow the `ui-shell-components` skill. If it is not installed: `pnpm dlx skills add eappflow/ui-shell --skill ui-shell-components`.
7. **No hardcoded texts** in an app that has translations: use the module's `t()`.
8. **Use only exported API.** Check the types in `node_modules/@eappflow/ui-shell/dist` when unsure.

## Add a module

For a separate workspace package, first set up its files with [references/module-package.md](references/module-package.md).

```ts
// src/index.ts
import type { EafModule } from "@eappflow/ui-shell";
import { menu as enMenu } from "./locales/en.json";
import { menu as plMenu } from "./locales/pl.json";

export function createOrdersModule(): EafModule {
  return {
    id: "orders",
    name: "Orders",
    version: "0.1.0",
    permissions: ["Orders"],
    routes: [
      {
        path: "orders",
        name: "orders",
        component: () => import("./views/OrdersView.vue"),
        meta: { permissions: ["Orders"] },
      },
      {
        path: "orders/:id",
        name: "order",
        component: () => import("./views/OrderView.vue"),
        meta: { permissions: ["Orders"] },
      },
    ],
    menuI18nMessages: { en: enMenu, pl: plMenu },
    menuModules: [
      {
        name: "Sales",
        nameKey: "group",
        icon: "pi pi-briefcase",
        items: [
          {
            name: "Orders",
            nameKey: "orders",
            icon: "pi pi-shopping-cart",
            path: "/orders",
            permissions: ["Orders"],
          },
        ],
      },
    ],
  };
}
```

Then register it in `main.ts`. The order of modules is the order of the menu groups:

```ts
app.use(EAppFlowUIShell, {
  modules: [createOrdersModule()],
  // ...
});
```

- Load views lazily with `() => import(...)`.
- `permissions: []` shows a menu item to every logged-in user. Otherwise one of the listed permissions is enough. They come from `AuthService.getCurrentUser()`.
- Groups with the same `name` merge, also across modules.
- `nameKey` is short and local to the module (`"orders"`, not `"menu.orders.orders"`). `name` is the fallback.
- A page under an item's path (`/orders/7`) keeps that item active. It needs no menu item of its own.
- For config from the host, take it as the factory's argument and `app.provide()` it in the module's `install(app)`.
- Menu items that depend on the user's data go in `menuSources`: `{ group, permissions, load }`. Reload them with `useEafNavigation().reloadMenuSource(source)`.

## Page title and breadcrumb

Pages in the menu get their title from it. For a record's page:

```ts
import { useBreadcrumb, usePageTitle } from "@eappflow/ui-shell";

usePageTitle(() => t("order_title", { number: order.value?.number }));
useBreadcrumb(() => order.value?.number ?? "");
```

Pass a getter or a ref. Don't set `document.title`.

## Translations

One composable per module:

```ts
// src/composables/i18n.ts
import { createScopedI18n } from "@eappflow/ui-shell";
import en from "../locales/en.json";
import pl from "../locales/pl.json";

export const useScopedI18n = createScopedI18n({ en, pl });
```

```ts
const { t } = useScopedI18n();
t("empty", "No orders yet", "Nie ma jeszcze zamówień"); // key, English, Polish
t("count", "{count} orders", "{count} zamówień", { count: 3 });
t("status.paid"); // from the locale files
```

Texts for one place go inline. Shared texts, and apps with more languages, use the locale files. Menu labels sit under their `menu` key: `{ "menu": { "group": "Sales", "orders": "Orders" } }`.

## Already in the shell

| Need                      | Use                                                    |
| ------------------------- | ------------------------------------------------------ |
| Toast                     | `useToast()` from `primevue/usetoast`                  |
| Confirmation              | `useConfirm()` from `primevue/useconfirm`              |
| Current user, permissions | `useAuthStore()`, `hasAnyPermission()`                 |
| Menu                      | `useEafNavigation()`                                   |
| Dark mode, sidebar, chat  | `useLayoutStore()`                                     |
| Pinned pages              | `usePinnedPages()`; `unpin(path)` for a deleted record |

The layout renders `<Toast />` and `<ConfirmDialog />`. Don't add a second one.

## More

Fetch these when the task needs them:

- [Setup, auth service, user preferences](https://github.com/eappflow/ui-shell/blob/main/docs/guide/getting-started.md)
- [Routes and menu](https://github.com/eappflow/ui-shell/blob/main/docs/core-concepts/routes-and-menu.md)
- [Translations](https://github.com/eappflow/ui-shell/blob/main/docs/core-concepts/translations.md)
- [AI assistant and its tools](https://github.com/eappflow/ui-shell/blob/main/docs/core-concepts/ai-assistant.md)
