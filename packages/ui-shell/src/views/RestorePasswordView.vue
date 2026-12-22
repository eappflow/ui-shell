<script setup lang="ts">
import { ref, computed, inject } from "vue";
import { useRouter } from "vue-router";
import Card from "primevue/card";
import Button from "primevue/button";
import InputText from "primevue/inputtext";
import Message from "primevue/message";
import IconField from "primevue/iconfield";
import InputIcon from "primevue/inputicon";
import { useAuthStore } from "../stores/useAuthStore";
import { APP_CONFIG_KEY } from "../services/interfaces";
import {
  useEafForm,
  EafFormItem,
  EafFormValidationSummary,
} from "@eappflow/ui-shell-components";
import { createRestorePasswordSchema } from "./authSchemas";
import { useScopedI18n } from "../composables/useScopedI18n";

const router = useRouter();
const authStore = useAuthStore();
const appConfig = inject(APP_CONFIG_KEY, { name: "App", version: "0.0.0" });
const { t } = useScopedI18n();

const $f = useEafForm({
  schema: createRestorePasswordSchema(t),
  exposeToAi: false,
  async onSubmit({ email }) {
    await authStore.restorePassword(email);
    success.value = true;
  },
});

const success = ref(false);

const uiCard = computed(() => appConfig.classes?.ui?.card);
const uiButton = computed(() => appConfig.classes?.ui?.button);
const uiInput = computed(() => appConfig.classes?.ui?.input);
const uiLabel = computed(() => appConfig.classes?.ui?.label);

function goToLogin() {
  router.push("/login");
}
</script>

<template>
  <Card :class="[uiCard?.root]">
    <template #title>
      <h1 :class="[uiCard?.title]">
        {{
          t("eaf.auth.restorePassword.title", "Reset Password", "Resetuj hasło")
        }}
      </h1>
    </template>

    <template #content>
      <form
        v-if="!success"
        class="flex flex-col gap-5 mt-5"
        @submit.prevent="$f.submit()"
      >
        <EafFormValidationSummary :form="$f" />

        <EafFormItem
          :field="$f.fields.email"
          :label="t('eaf.auth.restorePassword.email', 'Email', 'Email')"
          :label-class="uiLabel"
        >
          <IconField :class="[uiInput]">
            <InputIcon class="pi pi-envelope" />
            <InputText
              v-model="$f.data.email"
              type="email"
              :placeholder="
                t(
                  'eaf.auth.restorePassword.emailPlaceholder',
                  'Enter your email',
                  'Wprowadź swój email',
                )
              "
              :disabled="$f.loading.value"
              class="w-full"
              autocomplete="email"
            />
          </IconField>
        </EafFormItem>

        <Button
          type="submit"
          :label="
            t(
              'eaf.auth.restorePassword.submit',
              'Send Reset Link',
              'Wyślij link resetujący',
            )
          "
          :loading="$f.loading.value"
          :class="['w-full', uiButton]"
          size="large"
        />

        <div class="text-center">
          <Button
            :label="
              t(
                'eaf.auth.restorePassword.backToLogin',
                'Back to Login',
                'Powrót do logowania',
              )
            "
            link
            :disabled="$f.loading.value"
            @click="goToLogin"
          />
        </div>
      </form>

      <div v-else class="flex flex-col gap-5">
        <Message severity="success" :closable="false">
          {{
            t(
              "eaf.auth.restorePassword.sent",
              "If an account with this email exists, we have sent a link to set a new password. Check your inbox.",
              "Jeśli konto z tym adresem e-mail istnieje, wysłaliśmy link do ustawienia nowego hasła. Sprawdź skrzynkę.",
            )
          }}
        </Message>
        <Button
          :label="
            t(
              'eaf.auth.restorePassword.backToLogin',
              'Back to Login',
              'Powrót do logowania',
            )
          "
          :class="['w-full', uiButton]"
          size="large"
          @click="goToLogin"
        />
      </div>
    </template>
  </Card>
</template>
