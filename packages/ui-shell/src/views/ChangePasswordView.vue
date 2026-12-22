<script setup lang="ts">
import { ref } from "vue";
import Card from "primevue/card";
import Button from "primevue/button";
import Password from "primevue/password";
import IconField from "primevue/iconfield";
import InputIcon from "primevue/inputicon";
import Message from "primevue/message";
import { useToast } from "primevue/usetoast";
import {
  useEafForm,
  EafFormItem,
  EafFormValidationSummary,
} from "@eappflow/ui-shell-components";
import { createChangePasswordSchema } from "./authSchemas";
import { useAuthStore } from "../stores/useAuthStore";
import { useShellText } from "../composables/useShellText";
import { useEafAuthConfig } from "../composables/useEafAuthConfig";

const toast = useToast();
const authStore = useAuthStore();
const t = useShellText();
const { minPasswordLength: min } = useEafAuthConfig();

const $f = useEafForm({
  schema: createChangePasswordSchema(t, min),
  exposeToAi: false,
  // A failing call throws into useEafForm, which shows the server's errors on the
  // fields (or in the summary); the success below runs only when it resolved.
  async onSubmit({ currentPassword, newPassword }) {
    // A failed attempt must not keep an earlier success banner
    success.value = false;
    await authStore.changePassword(currentPassword, newPassword);
    // The form's reset, not resetForm() - that one hides the success message too
    $f.resetForm();
    success.value = true;
    toast.add({
      severity: "success",
      summary: t("eaf.auth.changePassword.toastSummary"),
      detail: t("eaf.auth.changePassword.toastDetail"),
      life: 5000,
    });
  },
});
const success = ref(false);

function resetForm() {
  $f.resetForm();
  success.value = false;
}
</script>

<template>
  <div class="w-full max-w-md mx-auto space-y-6">
    <div>
      <h1 class="text-3xl font-bold text-surface-900 dark:text-surface-100">
        {{ t("eaf.auth.changePassword.title") }}
      </h1>
      <p class="text-surface-600 dark:text-surface-400 mt-2">
        {{ t("eaf.auth.changePassword.subtitle") }}
      </p>
    </div>

    <Card>
      <template #header>
        <div class="px-6 pt-6">
          <h3 class="text-lg font-semibold flex items-center gap-2">
            <i class="pi pi-shield text-primary" />
            {{ t("eaf.auth.changePassword.tipsTitle") }}
          </h3>
        </div>
      </template>
      <template #content>
        <ul
          class="list-disc list-inside space-y-2 text-surface-700 dark:text-surface-300"
        >
          <li>{{ t("eaf.auth.changePassword.tipLength", { min }) }}</li>
          <li>{{ t("eaf.auth.changePassword.tipMixCase") }}</li>
          <li>{{ t("eaf.auth.changePassword.tipNumbers") }}</li>
          <li>{{ t("eaf.auth.changePassword.tipCommonWords") }}</li>
          <li>{{ t("eaf.auth.changePassword.tipReuse") }}</li>
          <li>{{ t("eaf.auth.changePassword.tipRegularly") }}</li>
        </ul>
      </template>
    </Card>

    <Card>
      <template #content>
        <form class="space-y-6" @submit.prevent="$f.submit()">
          <Message
            v-if="success"
            data-testid="change-password-success"
            severity="success"
            :closable="true"
            @close="success = false"
          >
            {{ t("eaf.auth.changePassword.success") }}
          </Message>

          <EafFormValidationSummary :form="$f" />

          <Message severity="info" :closable="false">
            {{ t("eaf.auth.changePassword.info") }}
          </Message>

          <!-- Like the login's password -->
          <EafFormItem
            v-slot="{ id }"
            :field="$f.fields.currentPassword"
            :label="t('eaf.auth.changePassword.currentPassword')"
          >
            <IconField>
              <InputIcon class="pi pi-lock" />
              <Password
                v-model="$f.data.currentPassword"
                :input-id="id"
                :disabled="$f.loading.value"
                :placeholder="
                  t('eaf.auth.changePassword.currentPasswordPlaceholder')
                "
                :feedback="false"
                toggle-mask
                class="w-full"
                input-class="w-full"
                autocomplete="current-password"
              />
            </IconField>
          </EafFormItem>

          <EafFormItem
            v-slot="{ id }"
            :field="$f.fields.newPassword"
            :label="t('eaf.auth.changePassword.newPassword')"
          >
            <IconField>
              <InputIcon class="pi pi-lock" />
              <Password
                v-model="$f.data.newPassword"
                :input-id="id"
                :disabled="$f.loading.value"
                :placeholder="
                  t('eaf.auth.changePassword.newPasswordPlaceholder')
                "
                :feedback="true"
                toggle-mask
                class="w-full"
                input-class="w-full"
                autocomplete="new-password"
              />
            </IconField>
            <small class="text-surface-500">{{
              t("eaf.auth.changePassword.minHint", { min })
            }}</small>
          </EafFormItem>

          <EafFormItem
            v-slot="{ id }"
            :field="$f.fields.confirmPassword"
            :label="t('eaf.auth.changePassword.confirmPassword')"
          >
            <IconField>
              <InputIcon class="pi pi-lock" />
              <Password
                v-model="$f.data.confirmPassword"
                :input-id="id"
                :disabled="$f.loading.value"
                :placeholder="t('eaf.auth.changePassword.confirmPassword')"
                :feedback="false"
                toggle-mask
                class="w-full"
                input-class="w-full"
                autocomplete="new-password"
              />
            </IconField>
          </EafFormItem>

          <div class="flex justify-end gap-3 pt-4">
            <Button
              :label="t('eaf.auth.changePassword.cancel')"
              severity="secondary"
              outlined
              :disabled="$f.loading.value"
              @click="resetForm"
            />
            <Button
              type="submit"
              :label="t('eaf.auth.changePassword.submit')"
              :loading="$f.loading.value"
            />
          </div>
        </form>
      </template>
    </Card>
  </div>
</template>
