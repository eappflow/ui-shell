# @eappflow/diagnostics

## 9.0.0

### Patch Changes

- Updated dependencies [27e49b9]
- Updated dependencies [ace4f99]
  - @eappflow/ui-shell@1.8.0

## 8.0.0

### Patch Changes

- Updated dependencies [50b1524]
  - @eappflow/ui-shell@1.7.0

## 7.0.0

### Patch Changes

- Updated dependencies [f76fa42]
- Updated dependencies [b33ec72]
  - @eappflow/ui-shell@1.6.0

## 6.0.0

### Patch Changes

- Updated dependencies [0d93569]
- Updated dependencies [c2cd179]
  - @eappflow/ui-shell@1.5.0

## 5.0.1

### Patch Changes

- Updated dependencies [4d6fcee]
  - @eappflow/ui-shell@1.4.1

## 5.0.0

### Patch Changes

- Updated dependencies [1c99089]
  - @eappflow/ui-shell@1.4.0

## 4.0.2

### Patch Changes

- Updated dependencies [7af28d8]
  - @eappflow/ui-shell@1.3.2

## 4.0.1

### Patch Changes

- @eappflow/ui-shell@1.3.1

## 4.0.0

### Patch Changes

- Updated dependencies [afba8c4]
- Updated dependencies [afba8c4]
  - @eappflow/ui-shell@1.3.0

## 3.0.2

### Patch Changes

- Updated dependencies [3ae3227]
- Updated dependencies [a34b15a]
- Updated dependencies [a34b15a]
  - @eappflow/ui-shell@1.2.2

## 3.0.1

### Patch Changes

- Updated dependencies [995cc18]
  - @eappflow/ui-shell@1.2.1

## 3.0.0

### Patch Changes

- Updated dependencies [81d010f]
- Updated dependencies [1bb9e96]
- Updated dependencies [46dad09]
  - @eappflow/ui-shell@1.2.0

## 2.0.0

### Patch Changes

- Updated dependencies [ae01916]
  - @eappflow/ui-shell@1.1.0

## 1.0.0

### Minor Changes

- aef870e: **BREAKING:** `./style` is no longer compiled CSS but a stylesheet for the host's own Tailwind build - its `@source` (the package's `dist`), theme tokens and the components' own CSS. Packages compiled separately and appended one after another let a plain class of one override a variant of another (`hidden` beating `md:block` hid the sidebar). Import it after Tailwind, PrimeUI and PrimeIcons, and declare the dark variant:

  ```css
  @import "tailwindcss";
  @import "tailwindcss-primeui";
  @import "primeicons/primeicons.css";
  @custom-variant dark (&:is(.dark, .dark *));
  @import "@eappflow/ui-shell/style";
  ```

### Patch Changes

- c5c647d: Fix published packages missing `dist`: the packages are now built before publish.
- Updated dependencies [aef870e]
- Updated dependencies [aef870e]
- Updated dependencies [aef870e]
- Updated dependencies [24db455]
- Updated dependencies [24db455]
- Updated dependencies [187bd2f]
- Updated dependencies [c5c647d]
- Updated dependencies [21c0c0d]
- Updated dependencies [187bd2f]
- Updated dependencies [aef870e]
  - @eappflow/ui-shell@1.0.0

## 0.1.1

### Patch Changes

- 3f023cf: Fix dark mode: the toggle now actually applies the dark theme (was silently disabled), the shell chrome, diagnostics panels, and Welcome page follow it correctly, and redundant PrimeVue Menu borders are removed.

  Refine the account menu: it drops the nested PrimeVue Menu in favour of standalone `ThemeColorPicker` (color dots) and `LanguageSelect` components, with a transparent menu background and primary-coloured active item. The unauthorized (login) layout gains a language selector and a dark-mode-aware login card, and the sidebar/menu styles move from custom CSS to Tailwind utilities.

- Updated dependencies [fe796a8]
- Updated dependencies [3f023cf]
- Updated dependencies [97e1329]
- Updated dependencies [f4ba5f8]
- Updated dependencies [325838a]
  - @eappflow/ui-shell@0.1.1
