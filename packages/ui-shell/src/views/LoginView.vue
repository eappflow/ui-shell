<script setup lang="ts">
import { ref, computed, inject } from "vue";
import { useRouter, useRoute } from "vue-router";
import Card from "primevue/card";
import Button from "primevue/button";
import InputText from "primevue/inputtext";
import Password from "primevue/password";
import IconField from "primevue/iconfield";
import InputIcon from "primevue/inputicon";
import Message from "primevue/message";
import { useAuthStore } from "../stores/useAuthStore";
import GoogleSignInButton from "../components/GoogleSignInButton.vue";
import { APP_CONFIG_KEY } from "../services/interfaces";
import {
  EafFormItem,
  EafFormValidationSummary,
  useEafForm,
} from "@eappflow/ui-shell-components";
import { loginSchema } from "./authSchemas";
import { useScopedI18n } from "../composables/useScopedI18n";

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const appConfig = inject(APP_CONFIG_KEY, { name: "App", version: "0.0.0" });
const { t } = useScopedI18n();

/** Passed by the recover-password page through the router's history state (see `redirectToLoginOnSuccess`) */
const NOTICE_STATE_KEY = "eafAuthNotice";
const NOTICE_NAMES = ["passwordSet", "passwordReset"] as const;
type NoticeName = (typeof NOTICE_NAMES)[number];

// Read once and dropped from the history entry, so a reload doesn't show it again
function takeNotice(): NoticeName | null {
  const { [NOTICE_STATE_KEY]: notice, ...state } = window.history.state ?? {};
  if (notice === undefined) return null;
  window.history.replaceState(state, "");
  return NOTICE_NAMES.find((name) => name === notice) ?? null;
}
const notice = takeNotice();
const noticeText = computed(() => {
  switch (notice) {
    case "passwordSet":
      return t(
        "eaf.auth.login.notice.passwordSet",
        "Your password has been set. Sign in with your new password.",
        "Twoje hasło zostało ustawione. Zaloguj się nowym hasłem.",
      );
    case "passwordReset":
      return t(
        "eaf.auth.login.notice.passwordReset",
        "Your password has been changed. Sign in with your new password.",
        "Twoje hasło zostało zmienione. Zaloguj się nowym hasłem.",
      );
    default:
      return "";
  }
});

const $f = useEafForm({
  schema: loginSchema,
  exposeToAi: false,
  async onSubmit({ login, password }) {
    await authStore.login(login, password);
    router.push(redirectUrl.value);
  },
});
const loadingSSO = ref(false);
const loading = computed(() => $f.loading.value || loadingSSO.value);

const uiButton = computed(() => appConfig.classes?.ui?.button);
const uiInput = computed(() => appConfig.classes?.ui?.input);
const uiLabel = computed(() => appConfig.classes?.ui?.label);

const redirectUrl = computed(() => {
  const redirect = route.query.redirect as string | undefined;
  if (redirect && typeof redirect === "string" && redirect.startsWith("/")) {
    return redirect;
  }
  return "/";
});

async function handleLoginWithMicrosoftSSO(): Promise<void> {
  loadingSSO.value = true;
  try {
    // It should redirect to Microsoft login page, so we don't need to handle the result here
    await authStore.loginWithMicrosoftSSO(redirectUrl.value);
  } catch {
    // Already parsed and shown via the shared validation banner in useAuthStore.
  } finally {
    loadingSSO.value = false;
  }
}

async function handleLoginWithGoogleSSO(credential: string): Promise<void> {
  loadingSSO.value = true;
  try {
    await authStore.loginWithGoogleSSO(credential);
    router.push(redirectUrl.value);
  } catch {
    // Already parsed and shown via the shared validation banner in useAuthStore.
  } finally {
    loadingSSO.value = false;
  }
}
</script>

<template>
  <Card>
    <template #title>
      <h1 class="eaf-login-title text-eaf-ink">
        {{ t("login", "Login", "Zaloguj się") }}
      </h1>
    </template>
    <template #content>
      <form class="flex flex-col gap-5 mt-5" @submit.prevent="$f.submit()">
        <Message
          v-if="notice"
          severity="success"
          :closable="false"
          data-testid="login-notice"
        >
          {{ noticeText }}
        </Message>

        <EafFormValidationSummary :form="$f" />

        <EafFormItem
          v-slot="{ id }"
          :field="$f.fields.login"
          :label="t('login', 'Login', 'Login')"
          :label-class="uiLabel"
        >
          <IconField :class="[uiInput]">
            <InputIcon class="pi pi-user" />
            <InputText
              :id="id"
              v-model="$f.data.login"
              data-testid="login-input"
              :placeholder="
                t('enter_login', 'Enter your login', 'Wprowadź swój login')
              "
              :disabled="loading"
              class="w-full"
              autocomplete="username"
            />
          </IconField>
        </EafFormItem>

        <EafFormItem
          v-slot="{ id }"
          :field="$f.fields.password"
          :label="t('password', 'Password', 'Hasło')"
          :label-class="uiLabel"
        >
          <IconField>
            <InputIcon class="pi pi-lock" />
            <Password
              v-model="$f.data.password"
              :input-id="id"
              :placeholder="
                t(
                  'enter_password',
                  'Enter your password',
                  'Wprowadź swoje hasło',
                )
              "
              :disabled="loading"
              :feedback="false"
              toggle-mask
              class="w-full"
              input-class="w-full"
              autocomplete="current-password"
              :pt="{
                pcInputText: { root: { 'data-testid': 'password-input' } },
              }"
            />
          </IconField>
        </EafFormItem>

        <div class="text-right">
          <router-link
            to="/restore-password"
            class="text-sm text-primary hover:underline"
          >
            {{
              t(
                "eaf.auth.login.forgotPassword",
                "Recover password",
                "Odzyskaj hasło",
              )
            }}
          </router-link>
        </div>

        <Button
          type="submit"
          data-testid="login-button"
          :label="t('login', 'Login', 'Login')"
          :loading="loading"
          :class="['w-full', uiButton]"
          size="large"
        />
        <Button
          v-if="authStore.isUsingMicrosoftSSO"
          type="button"
          variant="outlined"
          data-testid="login-microsoft-sso-button"
          :label="
            t(
              'login_with_microsoft',
              'Login with Microsoft',
              'Zaloguj się za pomocą Microsoft',
            )
          "
          :loading="loading"
          :class="['w-full', uiButton]"
          size="large"
          @click="handleLoginWithMicrosoftSSO"
        />
        <GoogleSignInButton @credential="handleLoginWithGoogleSSO" />
      </form>
    </template>
  </Card>
</template>
