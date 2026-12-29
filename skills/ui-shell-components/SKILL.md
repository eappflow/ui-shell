---
name: ui-shell-components
description: Build forms with @eappflow/ui-shell-components - useEafForm, EafFormItem, EafFormValidationSummary, Zod schemas, API errors, unsaved changes. Use whenever adding or editing a form, an edit dialog, an input with validation, or showing API validation errors in a Vue app that uses @eappflow/ui-shell or @eappflow/ui-shell-components.
---

# Forms with @eappflow/ui-shell-components

Every form uses `useEafForm` + `EafFormItem`. They hold the values, validate, submit, track loading and show errors. Inputs are PrimeVue components.

## Rules

1. **No hand-made form logic.** No `reactive` form object with an `errors` map, no `isSubmitting` ref, no `try/catch` that maps API errors, no other form library (`@primevue/forms`, VeeValidate, FormKit).
2. **Every input sits in an `EafFormItem`** with `:field="$f.fields.<path>"`. It renders the label, the required `*`, the error and the input's invalid state. Don't add your own `<label>`, `:invalid`, `<small>` error or `*`.
3. **Take the `id` from the slot** (`v-slot="{ id }"`) and give it to the input, so the label points at it. Never write the id by hand. The prop depends on the component, see [Inputs](#inputs).
4. **Rules live in the Zod schema** (Zod 4). If the app generates schemas from its API (e.g. with Orval), use the generated one and `.extend()` / `.omit()` / `.pick()` it. Don't write a copy.
5. **Don't repeat empty values.** The form starts with the schema's empty values. Pass `defaultValues` only for what differs.
6. **Refs need `.value` in templates too**: `$f.loading.value`, `$f.isDirty.value`. `$f.data` and `$f.fields` don't.
7. **Use only the API described here.** If something is missing, read the types in `node_modules/@eappflow/ui-shell-components/dist` instead of guessing.

## Example

```vue
<script setup lang="ts">
import { z } from "zod";
import Button from "primevue/button";
import InputText from "primevue/inputtext";
import Select from "primevue/select";
import {
  EafFormItem,
  EafFormValidationSummary,
  useEafForm,
} from "@eappflow/ui-shell-components";
import { api } from "../api";

const emit = defineEmits<{ saved: [] }>();

const $f = useEafForm({
  schema: z.object({
    name: z.string().min(1),
    email: z.email(),
    type: z.enum(["person", "company"]),
    address: z.object({ city: z.string() }),
  }),
  async onSubmit(values) {
    await api.saveContact(values);
    emit("saved"); // reached only on success
  },
});
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="$f.submit()">
    <EafFormValidationSummary :form="$f" />

    <EafFormItem v-slot="{ id }" :field="$f.fields.name" label="Name">
      <InputText :id="id" v-model="$f.data.name" fluid />
    </EafFormItem>
    <EafFormItem v-slot="{ id }" :field="$f.fields.email" label="Email">
      <InputText :id="id" v-model="$f.data.email" type="email" fluid />
    </EafFormItem>
    <EafFormItem v-slot="{ id }" :field="$f.fields.type" label="Type">
      <Select
        :label-id="id"
        v-model="$f.data.type"
        :options="['person', 'company']"
        fluid
      />
    </EafFormItem>
    <EafFormItem v-slot="{ id }" :field="$f.fields.address.city" label="City">
      <InputText :id="id" v-model="$f.data.address.city" fluid />
    </EafFormItem>

    <Button type="submit" label="Save" :loading="$f.loading.value" />
  </form>
</template>
```

Always render `EafFormValidationSummary`: errors that belong to no visible field show only there.

In an app that translates its texts, pass translated labels (`:label="t('name', 'Name', 'Nazwa')"`).

## Inputs

| Component                                                                                                         | Gets the slot's `id` as |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `InputText`, `Textarea`                                                                                           | `:id`                   |
| `InputNumber`, `DatePicker`, `Password`, `MultiSelect`, `AutoComplete`, `Checkbox`, `RadioButton`, `ToggleSwitch` | `:input-id`             |
| `Select`                                                                                                          | `:label-id`             |

## Schema

- `z.string()` may stay empty. `z.string().min(1)` is required.
- `z.number()`, `z.date()`, `z.enum()`, `z.email()` are required as they are. `.nullable()` or `.optional()` lets them stay empty.
- Start values: `""` for strings, `null` for numbers, dates and enums, `false`, `[]`, sub-objects with their fields, and whatever `.default()` declares.
- In `onSubmit`, an empty value is already `null` where the schema takes `null`, or left out where it takes `undefined`. Don't write `value || null`.
- The "required" message and Zod's messages are already translated (en/pl). Add your own only when it says more: `z.string().regex(/^\d{5}$/, { error: () => t("zip_format") })`.
- Fields are checked when focus leaves them, then on every change. `validateOn: "change" | "submit"` changes that.

Keep nested data nested (`$f.data.address.city`), as the API takes it. UI state such as the active tab is a separate `ref`, not a form field.

For a list, use the index: `:field="$f.fields.items[index].name"` with `v-model="$f.data.items[index].name"`.

## Editing a record

```ts
$f.resetForm(await api.getContact(id)); // load it
$f.resetForm(); // back to an empty form
```

`resetForm` clears the errors and makes the given values the clean state. Don't use `Object.assign($f.data, record)`: it validates the loaded values and marks the form dirty. After a save that keeps the form open, call `$f.resetForm(saved)`.

## Unsaved changes

`$f.isDirty.value` is for the whole form, `$f.fields.<path>.$dirty` for one field. Don't compare the values yourself.

A dialog asks before it drops changes:

```vue
<script setup lang="ts">
import { watch } from "vue";
import { z } from "zod";
import Button from "primevue/button";
import Dialog from "primevue/dialog";
import InputText from "primevue/inputtext";
import { useConfirm } from "primevue/useconfirm";
import {
  EafFormItem,
  EafFormValidationSummary,
  useEafForm,
} from "@eappflow/ui-shell-components";
import { api } from "../api";

const props = defineProps<{ contact: { name: string } }>();
const visible = defineModel<boolean>("visible", { required: true });
const confirm = useConfirm();

const $f = useEafForm({
  schema: z.object({ name: z.string().min(1) }),
  exposeToAi: visible, // the AI chat sees the form only while it is open
  async onSubmit(values) {
    await api.saveContact(values);
    visible.value = false;
  },
});

watch(
  visible,
  (open) => {
    if (open) $f.resetForm(props.contact);
  },
  { immediate: true },
);

function close() {
  if (!$f.isDirty.value) {
    visible.value = false;
    return;
  }
  confirm.require({
    header: "Unsaved changes",
    message: "Close the dialog and lose your changes?",
    accept: () => {
      visible.value = false;
    },
  });
}
</script>

<template>
  <Dialog :visible="visible" modal header="Contact" @update:visible="close">
    <form id="contact-form" @submit.prevent="$f.submit()">
      <EafFormValidationSummary :form="$f" />
      <EafFormItem v-slot="{ id }" :field="$f.fields.name" label="Name">
        <InputText :id="id" v-model="$f.data.name" fluid />
      </EafFormItem>
    </form>
    <template #footer>
      <Button label="Cancel" text @click="close" />
      <Button
        type="submit"
        form="contact-form"
        label="Save"
        :disabled="!$f.isDirty.value"
        :loading="$f.loading.value"
      />
    </template>
  </Dialog>
</template>
```

`@eappflow/ui-shell` already installs the confirm and toast services and renders `<ConfirmDialog />` and `<Toast />`. Don't add them again.

## API errors

Let `onSubmit` throw. The form passes the error to the app's parser and puts the messages on the fields by path (`email`, `address.city`, `items[0].name`), the rest in the summary.

- The default parser reads Axios errors with status 400 or 422 and a body of `{ message, validationErrors: { "<path>": ["..."] } }`.
- For another shape, write one `EafFormApiErrorParser` and pass it once in `app.use(EAppFlowUIShell, { services: { parseApiError } })`. Don't remap keys in each form.
- Other errors (500, no network) are not shown by the form and `submit()` does not throw them again. Show those globally, e.g. a toast from an HTTP interceptor.
- For a call outside `onSubmit`, use `$f.handleApiError(error)`. It returns `false` when the error is not one to show.
- For a button with no form (delete, print), use `useActionValidation().handleApiError(error)` and render `<EafActionValidationMessage />` on the page.
- To set an error yourself: `$f.fields.email.$setError("...")`.

## AI chat

The shell's AI chat can read and fill every form on screen, never submit it. Set `exposeToAi: false` for sensitive forms, or describe the fields: `exposeToAi: { $description: "A new contact", phone: "With the country code" }`.

More: https://github.com/eappflow/ui-shell/blob/main/docs/core-concepts/forms.md
