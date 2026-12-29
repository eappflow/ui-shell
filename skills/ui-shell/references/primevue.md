# PrimeVue in views

The shell uses PrimeVue 4 with Tailwind 4. Views use the same, so they follow the theme and dark mode.

## Component first

Use a PrimeVue component before writing markup:

| Need                             | Component                                                              |
| -------------------------------- | ---------------------------------------------------------------------- |
| Action                           | `Button` (`severity`, `variant`, `size`, `icon`, `loading`)            |
| Table                            | `DataTable` + `Column`                                                 |
| Modal, side panel, small overlay | `Dialog`, `Drawer`, `Popover`                                          |
| Text, number, date               | `InputText`, `Textarea`, `InputNumber`, `DatePicker`                   |
| Choice                           | `Select`, `MultiSelect`, `AutoComplete`, `RadioButton`, `SelectButton` |
| Yes/no                           | `Checkbox`, `ToggleSwitch`                                             |
| Section, tabs                    | `Card`, `Panel`, `Tabs`                                                |
| Status, notice                   | `Tag`, `Badge`, `Message`                                              |
| Loading                          | `Skeleton`, `ProgressSpinner`, the component's own `loading` prop      |

## Version 4 names

Don't use the version 3 names: `Dropdown` is `Select`, `Calendar` is `DatePicker`, `OverlayPanel` is `Popover`, `Sidebar` is `Drawer`, `InputSwitch` is `ToggleSwitch`, `TabView` is `Tabs`.

Check props in `node_modules/primevue/<component>/index.d.ts`, not from memory.

## Imports

If the app's `vite.config.ts` has `PrimeVueResolver()`, components are imported automatically: add no imports. Otherwise import each one from its own path:

```ts
import Button from "primevue/button";
```

Not from `"primevue"`.

## Props before classes

```vue
<!-- Wrong -->
<InputText class="w-full" />
<Button class="bg-red-500 text-white" label="Delete" />

<!-- Right -->
<InputText fluid />
<Button severity="danger" label="Delete" />
```

- Use `disabled`, `loading`, `severity`, `variant`, `size` for state and look.
- Wrap a group of inputs in `<Fluid>` instead of repeating `fluid`.
- Tailwind classes are for layout around components: `flex`, `grid`, `gap-4`, `p-4`.

## Colors and icons

- Use theme colors: `text-primary`, `bg-primary`, `text-surface-500`, `text-muted-color`. No hex values.
- Dark mode is the `.dark` class on `<html>`. When a surface shade needs a dark variant, use `dark:`.
- Icons are PrimeIcons classes: `icon="pi pi-plus"`. If the app has its own icon set, use that.
- A button with only an icon needs an `aria-label`.
