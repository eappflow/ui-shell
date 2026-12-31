# @eappflow/ui-shell

## 1.8.0

### Minor Changes

- ace4f99: Add "Sign in with Google" (Google Identity Services): provide `services.googleSSOService` (`clientId` + `login({ credential })`, which exchanges the Google ID token for the app's tokens) and the login page shows Google's button. `EafGoogleSignInButton` renders the same button elsewhere, e.g. for a page that links the signed-in user's Google account, and emits the ID token as `credential`.

### Patch Changes

- 27e49b9: Dialog backdrop now eases along with the AI panel's slide, and the dialog keeps its own `max-w-*` while the panel is open.

## 1.7.0

### Minor Changes

- 50b1524: Password pages work end to end and can be tuned by the host, all opt-in except the change-password fix:

  - **Behaviour change:** `ChangePasswordView` now calls `AuthService.changePassword` (through the new `useAuthStore().changePassword`) and shows the server's errors under the fields or in the summary. The success message and toast appear only after the call resolved. Before, it only pretended to succeed, so a host that did not implement `changePassword` (the default throws) now sees an error there. Implement `changePassword` in your `AuthService`.
  - New `AppConfig.auth` (`EafAuthConfig`): `password.minLength` (default 6, as before) drives the change and recover forms, their hints and tips; `passwordReset.redirectToLoginOnSuccess` (default false) sends the user to the login page with a success notice after a password was set.
  - New optional `AuthService.validatePasswordResetToken(token): Promise<PasswordResetTokenStatus>` (`PasswordResetTokenState`, `PasswordResetTokenStatus` exported). The recover-password page shows a loading state, then invalid / expired / used panels with "Request a new link", or the form. `purpose: "invitation"` switches it to "Set your password" wording, `username` and `expiresAt` are shown when given. Without the hook, or when it fails, the page shows the form as before.
  - The recover-password token is also read from the URL fragment `#token=...` (and removed from the address bar); the `/recover-password/:token` path keeps working.
  - All texts of the password pages (and the login's "Recover password" link) are inline English/Polish texts under `eaf.auth.*` keys, so a host overrides any of them through `i18nConfig.messages`. Previously English-only texts now have Polish too.
  - **Default English/Polish texts of the auth views changed** (visible to every consumer that does not override them): the restore page's answer is now neutral ("If an account with this email exists, we have sent a link...") and no longer claims a 2-day lifetime; the recover page no longer says "valid for 2 days" (a validity is shown only when `expiresAt` is given) and says "This link can only be used once."; the recover info and success texts were reworded.
  - `RecoverPasswordView` uses `useEafForm` with a Zod schema like the other forms.

  See `docs/core-concepts/password-flows.md` and "Changing the shell's texts" in `docs/core-concepts/translations.md`.

## 1.6.0

### Minor Changes

- f76fa42: Show the app version (`appConfig.version`) at the bottom of the account menu, and the API version under it when the new `appConfig.apiVersion` is set. It takes a plain string, a ref or a getter, for apps that learn it from an API response.

### Patch Changes

- b33ec72: Add sidebar menu search with `Ctrl+K` / `⌘K` shortcut, `Escape` / `Enter` keyboard handling, mobile drawer search, and filtering across folded menu groups.

## 1.5.0

### Minor Changes

- c2cd179: Keep a record's list page active in the sidebar (`/area-managers/7` keeps `/area-managers` highlighted), also in a folded group. Add `authorized.menu.scrollToActiveItem` to scroll the sidebar to the active item. Export the `EafMenuConfig` and `EafAuthorizedAreaConfig` types.

### Patch Changes

- 0d93569: Redirect unmatched layout root (e.g. `/` with no index child route) to the first visible sidebar menu item, waiting for async `menuSources` if still loading. Expose `visibleMenuModules` from `useEafNavigation`.

## 1.4.1

### Patch Changes

- 4d6fcee: Don't warn about missing i18n keys for translations given inline texts.
- Updated dependencies [2c23802]
- Updated dependencies [2c23802]
  - @eappflow/ui-shell-components@0.2.3

## 1.4.0

### Minor Changes

- 1c99089: Add a breadcrumb to the app header. It shows where the page is: its menu group, its menu page and the visited pages above it by path, each leading back to where the user left it, with its tab and filters. A page belongs to the menu page its path starts with, or to the one set in `meta.breadcrumbParent`. Pages name themselves with the new `useBreadcrumb(label)`, else by their tab's title. On narrow screens the header shows a single link back to the page above.

## 1.3.2

### Patch Changes

- 7af28d8: The "Ask AI" button is back in the header (`AppHeader`'s `aiChat` prop, `toggleAiChat` event) in place of the floating one.
- Updated dependencies [0b3d09f]
  - @eappflow/ui-shell-components@0.2.2

## 1.3.1

### Patch Changes

- Updated dependencies [326d2d9]
  - @eappflow/ui-shell-components@0.2.1

## 1.3.0

### Minor Changes

- afba8c4: Menu items loaded at run time, e.g. the user's own dashboards: a module lists `menuSources`, the shell loads them for the signed-in user and drops them on sign-out, `useEafNavigation().reloadMenuSource(source)` loads them again.
- afba8c4: `usePinnedPages()` lets a module unpin a page that is gone, e.g. a deleted record's.

## 1.2.2

### Patch Changes

- 3ae3227: In the compact sidebar a folded menu group is a single divider, without its pages.
- a34b15a: Menu pages are links: Ctrl+click, the middle button and the context menu open them in a new tab.
- a34b15a: The browser tab's title is the page's menu group and name, e.g. `Sales | Orders`, in the user's language. Pages off the menu have the app's name. A page sets its own with `usePageTitle()`; the AI chat page shows the open conversation's title.

## 1.2.1

### Patch Changes

- 995cc18: The menu's pin button is a pin, not a star, and shows on hover only. The "Pinned" group's name has a pin icon.

## 1.2.0

### Minor Changes

- 81d010f: Menu groups fold with a click on their name. The choice is remembered per browser.
- 1bb9e96: Menu pages can be pinned to a "Pinned" group at the top of the menu. The new `UserPreferencesService` keeps the user's dark mode, language and pins (in `localStorage` by default).
- 46dad09: Refresh tokens in token mode. `AuthResult` carries a `refreshToken` next to the `accessToken`, `AuthService` gets `refresh()` (required on `TokenAuthService`) and `logout()` receives `{ refreshToken }`. `useAuthStore().refreshAccessToken()` swaps the tokens - the host's HTTP client calls it on a 401 and retries once. Requests failing together share one refresh, other tabs wait on a Web Lock, and a failed refresh logs out.

## 1.1.0

### Minor Changes

- ae01916: Chat panel state lives in `useLayoutStore` (`chatPanelOpen`, `toggleChatPanel`). The "Ask AI" button is now a floating button above dialogs, so `AppHeader` no longer has the `aiChat` prop.

## 1.0.0

### Minor Changes

- aef870e: AI chat: provide an `AiChatService` under `AI_CHAT_SERVICE_KEY` for the chat panel, `EafAiChatView` gives it a full page. Its tools fill the forms on screen (`exposeToAi`), open app pages, and run what screens (`useEafAiTool`) and modules (`aiTools`) add, with zod arguments. `canChangeModel` with `getModels()` adds a model picker.
- aef870e: **BREAKING:** `useEafForm` validates with a zod `schema` (zod 4 peer dependency) instead of `rules`, and takes its type from it. `data` → `defaultValues`, `$f.submit(handler)` → `onSubmit` in the config and `$f.submit()`, `validateOnChange` → `validateOn` (`"blur"` by default). Breaking in 0.x, hence a minor bump. A field is required when its schema takes no empty value (`z.string().min(1)`, `z.number()`), `defaultValues` is optional - the form starts from the schema's empty values - and `onSubmit` gets empty values as `null` or left out, as the schema takes them, so an API's generated schema (e.g. orval's zod) fits as it is. `EafFormValidationSummary` also shows the errors of fields no `EafFormItem` shows, and zod's messages follow vue-i18n's language (English or Polish).
- 24db455: `supportedLanguages` uses `displayName` shown as-is instead of translated `displayNameKey`.
- 24db455: Logo is now a Vue component, set per area: `authorized.logo` / `unauthorized.logo`.
- 21c0c0d: - `AuthService.mode` selects the auth transport: `"token"` (default — `login()` resolves with `accessToken`, which the shell keeps in `localStorage`) or `"session"` (the backend keeps the session, e.g. an HttpOnly cookie; `login()` resolves with nothing and the shell calls `getCurrentUser()` on boot instead of looking for a stored token).
  - `AuthService` stays a single interface — `login()` now returns `Promise<AuthResult | void>` — so existing implementations, including `class … implements AuthService`, keep compiling. `TokenAuthService` and `SessionAuthService` are exported as narrower convenience subtypes.
  - `useAuthStore` gained `restoreSession()`; `initializeFromStorage()` remains as a deprecated alias. `isAuthenticated` is now derived from the loaded user alone, so it works in both modes without an access token.
- 187bd2f: - Sidebar collapses to an icon rail that expands on hover, state persisted. It has its own collapse button; the header one is for mobile.
  - Primary color is driven through PrimeVue preset palettes.
  - Externalize `@primeuix` so theme updates reach the host.
- aef870e: **BREAKING:** `./style` is no longer compiled CSS but a stylesheet for the host's own Tailwind build - its `@source` (the package's `dist`), theme tokens and the components' own CSS. Packages compiled separately and appended one after another let a plain class of one override a variant of another (`hidden` beating `md:block` hid the sidebar). Import it after Tailwind, PrimeUI and PrimeIcons, and declare the dark variant:

  ```css
  @import "tailwindcss";
  @import "tailwindcss-primeui";
  @import "primeicons/primeicons.css";
  @custom-variant dark (&:is(.dark, .dark *));
  @import "@eappflow/ui-shell/style";
  ```

### Patch Changes

- aef870e: The account menu's Change Password opens a working page: the shell registers `/change-password` (an app's own route wins), the menu closes, and the success message shows.
- 187bd2f: **BREAKING:** `EafFormItem` drops the `form` prop - pass a field from `$f.fields` instead: `for="email" :form="$f"` → `:field="$f.fields.email"`. A typo in it is a type error. A field's state lives on the field: `$f.fields.email.$error` / `$errors` / `$required` / `$setError(msg)` / `$clearError()` replace the form's `getFieldError`, `getAllFieldErrors`, `hasFieldError`, `isFieldRequired`, `setFieldError` and `clearFieldError` (for a path known only at runtime use `$f.fieldErrors`). `showAllErrors` is gone - `EafFormItem` shows the field's first error. Breaking in 0.x, hence a minor bump.

  `useEafForm` supports nested data (`{ address: { street: string } }`):

  - **`$f.fields`** mirrors the data with LSP completion at every level, array indexes included: `:field="$f.fields.users[2].email"` (`EafFields<T>`, `EafField`). `data-testid` and the label's `for` are the path (`"users[2].email"`), the error - now a PrimeVue `Message` (`severity="error" size="small" variant="simple"`) instead of a red `<small>` - is under `${path}-error`; the slot gets the path as `id` for the input (`v-slot="{ id }"` → `:id="id"`, replacing the slot's `field`) and `EafFormItem` no longer sets `name` on it; while there's an error, PrimeVue inputs anywhere inside turn invalid - wrapped ones too, e.g. in an `IconField`, and `Password`, `DatePicker`, `InputNumber` - through an injected `$pcFormField`, as under PrimeVue Forms' `FormField`; no `p-invalid` class is added by `EafFormItem` any more.
  - **Errors keyed by field path** (`address.street`, `items[0].name` - the API's format), from `validate()` and from API errors. Errors on paths not in the data go to the summary.
  - **`resetForm()` restores nested data** from a deep copy taken at creation; `resetForm(data)` puts the given data in instead (e.g. a loaded record), clearing errors without validating it.
  - New types: `EafField`, `EafFields`.

  The `primevue` peer range is now `^4.2.0` (still below 5): the error `Message` uses `size`/`variant`, added in 4.2.0.

  The login and password views use `$f.fields`.

- c5c647d: Fix published packages missing `dist`: the packages are now built before publish.
- Updated dependencies [aef870e]
- Updated dependencies [aef870e]
- Updated dependencies [187bd2f]
- Updated dependencies [c5c647d]
- Updated dependencies [aef870e]
  - @eappflow/ui-shell-components@0.2.0

## 0.1.1

### Patch Changes

- fe796a8: Fix stale validation banner (e.g. a failed Microsoft account link/login) staying visible after a subsequent successful login.
- 3f023cf: Fix dark mode: the toggle now actually applies the dark theme (was silently disabled), the shell chrome, diagnostics panels, and Welcome page follow it correctly, and redundant PrimeVue Menu borders are removed.

  Refine the account menu: it drops the nested PrimeVue Menu in favour of standalone `ThemeColorPicker` (color dots) and `LanguageSelect` components, with a transparent menu background and primary-coloured active item. The unauthorized (login) layout gains a language selector and a dark-mode-aware login card, and the sidebar/menu styles move from custom CSS to Tailwind utilities.

- 97e1329: Export a named `ScopedI18nComposer` type for `createScopedI18n`'s return value, fixing a TypeScript error some consumers hit when re-exporting it.
- f4ba5f8: `required: true` in `useEafForm` now falls back to a translated message (`validation.required`), overridable via `i18nConfig.messages`.
- 325838a: Login and Microsoft SSO errors are now shown through a shared validation banner instead of being scattered across individual forms.
- Updated dependencies [3f023cf]
- Updated dependencies [f4ba5f8]
- Updated dependencies [325838a]
  - @eappflow/ui-shell-components@0.1.1
