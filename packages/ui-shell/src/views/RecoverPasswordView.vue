<script setup lang="ts">
import { ref, computed, inject, onMounted, watch } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import Card from "primevue/card";
import Button from "primevue/button";
import Password from "primevue/password";
import Message from "primevue/message";
import IconField from "primevue/iconfield";
import InputIcon from "primevue/inputicon";
import { useAuthStore } from "../stores/useAuthStore";
import { APP_CONFIG_KEY } from "../services/interfaces";
import type { PasswordResetTokenStatus } from "../types";
import {
  useEafForm,
  EafFormItem,
  EafFormValidationSummary,
} from "@eappflow/ui-shell-components";
import UnauthorizedEafLogo from "../components/UnauthorizedEafLogo.vue";
import { createRecoverPasswordSchema } from "./authSchemas";
import { useScopedI18n } from "../composables/useScopedI18n";
import { useEafAuthConfig } from "../composables/useEafAuthConfig";

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const appConfig = inject(APP_CONFIG_KEY, { name: "App", version: "0.0.0" });
const { t } = useScopedI18n();
const { locale } = useI18n({ useScope: "global" });
const { minPasswordLength: min, redirectToLoginOnReset } = useEafAuthConfig();

/**
 * The link's token: `/recover-password/<token>` (the path parameter) or
 * `/recover-password#token=<token>`. The fragment is the safer one - it is
 * never sent to a server or in a Referer - and is taken off the address bar once read.
 */
function readToken(): { token: string; fromHash: boolean } {
  const fromPath = route.params.token;
  if (typeof fromPath === "string" && fromPath) {
    return { token: fromPath, fromHash: false };
  }
  // vue-router already decodes `route.hash`; URLSearchParams would decode it a
  // second time and turn a "+" in the token into a space.
  const fromHash = /(?:^#|&)token=([^&]*)/.exec(route.hash)?.[1] ?? "";
  return { token: fromHash, fromHash: !!fromHash };
}

const initial = readToken();
const token = ref(initial.token);
// Without a token there is nothing to check
const checking = ref(!!token.value);
const status = ref<PasswordResetTokenStatus>();
const success = ref(false);

const isInvitation = computed(() => status.value?.purpose === "invitation");
const username = computed(() => status.value?.username);
const validUntil = computed(() => {
  const expiresAt = status.value?.expiresAt;
  if (!expiresAt || Number.isNaN(Date.parse(expiresAt))) return null;
  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(expiresAt));
});

type Panel =
  | "missing"
  | "loading"
  | "invalid"
  | "expired"
  | "used"
  | "success"
  | "form";

const panel = computed<Panel>(() => {
  if (!token.value) return "missing";
  if (checking.value) return "loading";
  if (success.value) return "success";
  const state = status.value?.state;
  if (!state || state === "valid") return "form";
  // A state the shell does not know (a host's own) is a link it cannot use
  return state === "expired" || state === "used" ? state : "invalid";
});

const deadPanelTexts = computed(() => ({
  missing: t(
    "eaf.auth.recoverPassword.tokenMissing",
    "Invalid or missing reset token",
    "Nieprawidłowy lub brakujący token resetowania",
  ),
  invalid: t(
    "eaf.auth.recoverPassword.tokenInvalid",
    "This link is not valid. Request a new one.",
    "Ten link jest nieprawidłowy. Poproś o nowy.",
  ),
  expired: t(
    "eaf.auth.recoverPassword.tokenExpired",
    "This link has expired. Request a new one.",
    "Ten link wygasł. Poproś o nowy.",
  ),
  used: t(
    "eaf.auth.recoverPassword.tokenUsed",
    "This link has already been used. Request a new one if you need to.",
    "Ten link został już użyty. W razie potrzeby poproś o nowy.",
  ),
}));

// Differ between a reset and an invitation
const texts = computed(() =>
  isInvitation.value
    ? {
        title: t(
          "eaf.auth.recoverPassword.invitation.title",
          "Set Your Password",
          "Ustaw hasło",
        ),
        subtitle: t(
          "eaf.auth.recoverPassword.invitation.subtitle",
          "Choose a password to activate your account",
          "Wybierz hasło, aby aktywować konto",
        ),
        submit: t(
          "eaf.auth.recoverPassword.invitation.submit",
          "Set Password",
          "Ustaw hasło",
        ),
        success: t(
          "eaf.auth.recoverPassword.invitation.success",
          "Your password has been set! You can now log in.",
          "Twoje hasło zostało ustawione! Możesz się teraz zalogować.",
        ),
      }
    : {
        title: t(
          "eaf.auth.recoverPassword.title",
          "Reset Your Password",
          "Zresetuj swoje hasło",
        ),
        subtitle: t(
          "eaf.auth.recoverPassword.subtitle",
          "Enter your new password below",
          "Wprowadź swoje nowe hasło poniżej",
        ),
        submit: t(
          "eaf.auth.recoverPassword.submit",
          "Reset Password",
          "Resetuj hasło",
        ),
        success: t(
          "eaf.auth.recoverPassword.success",
          "Your password has been successfully reset! You can now log in with your new password.",
          "Twoje hasło zostało zresetowane! Możesz się teraz zalogować nowym hasłem.",
        ),
      },
);

const $f = useEafForm({
  schema: createRecoverPasswordSchema(t, min),
  exposeToAi: false,
  async onSubmit({ newPassword }) {
    await authStore.recoverPassword(token.value, newPassword);
    if (redirectToLoginOnReset) {
      await router.push({
        name: "login",
        state: {
          eafAuthNotice: isInvitation.value ? "passwordSet" : "passwordReset",
        },
      });
      return;
    }
    success.value = true;
  },
});

const uiCard = computed(() => appConfig.classes?.ui?.card);
const uiButton = computed(() => appConfig.classes?.ui?.button);
const uiInput = computed(() => appConfig.classes?.ui?.input);
const uiLabel = computed(() => appConfig.classes?.ui?.label);

// Only the newest check may set the result (the route can change meanwhile)
let checkRun = 0;
// The strip below changes the route; the empty token it leaves is not a new link
let stripping = false;
const routeName = route.name;

async function checkToken() {
  const run = ++checkRun;
  checking.value = true;
  status.value = undefined;
  try {
    const result = await authStore.validatePasswordResetToken(token.value);
    if (run === checkRun) status.value = result;
  } catch {
    // A failing check must not block the page - submitting still validates on the server
    if (run === checkRun) status.value = undefined;
  } finally {
    if (run === checkRun) checking.value = false;
  }
}

function stripHash() {
  // The token stays in this component; the address bar no longer carries it
  stripping = true;
  router.replace({ hash: "" });
}

onMounted(() => {
  if (initial.fromHash) stripHash();
  if (token.value) checkToken();
});

// The same instance can be given another link (the router reuses it for the same route)
watch(
  () => `${String(route.params.token ?? "")}|${route.hash}`,
  () => {
    if (route.name !== routeName) return;
    const next = readToken();
    if (!next.token && stripping) {
      stripping = false;
      return;
    }
    stripping = false;
    checkRun++;
    token.value = next.token;
    success.value = false;
    status.value = undefined;
    $f.resetForm();
    if (next.fromHash) stripHash();
    if (next.token) checkToken();
    else checking.value = false;
  },
);

function goToLogin() {
  router.push("/login");
}

function requestNewReset() {
  router.push("/restore-password");
}
</script>

<template>
  <Card :class="[uiCard?.root]">
    <template #title>
      <div
        class="flex gap-4 justify-center mb-5 pb-3 border-b-1 border-surface-200"
      >
        <UnauthorizedEafLogo :show-app-name="false" />
      </div>
      <div class="mb-5">
        <h1
          data-testid="recover-title"
          :class="['eaf-recover-password-title', uiCard?.title]"
        >
          {{ texts.title }}
        </h1>
      </div>
    </template>
    <template #subtitle>
      <span :class="[uiCard?.subtitle]">
        {{ texts.subtitle }}
      </span>
    </template>
    <template #content>
      <div
        v-if="panel === 'loading'"
        data-testid="recover-loading"
        role="status"
        aria-live="polite"
        class="flex items-center justify-center gap-3 py-6"
      >
        <i class="pi pi-spin pi-spinner" />
        {{
          t(
            "eaf.auth.recoverPassword.loading",
            "Checking your link...",
            "Sprawdzamy Twój link...",
          )
        }}
      </div>

      <!-- No token, or a link that is invalid, expired or already used -->
      <div
        v-else-if="
          panel === 'missing' ||
          panel === 'invalid' ||
          panel === 'expired' ||
          panel === 'used'
        "
        :data-testid="`recover-token-${panel}`"
        class="flex flex-col gap-5"
      >
        <Message severity="error" :closable="false">
          {{ deadPanelTexts[panel] }}
        </Message>
        <div class="flex flex-col gap-3">
          <Button
            data-testid="recover-request-new"
            :label="
              t(
                'eaf.auth.recoverPassword.requestNewLink',
                'Request New Reset Link',
                'Poproś o nowy link resetujący',
              )
            "
            :class="['w-full', uiButton]"
            size="large"
            @click="requestNewReset"
          />
          <Button
            :label="
              t(
                'eaf.auth.recoverPassword.backToLogin',
                'Back to Login',
                'Wróć do logowania',
              )
            "
            severity="secondary"
            outlined
            :class="['w-full', uiButton]"
            size="large"
            @click="goToLogin"
          />
        </div>
      </div>

      <form
        v-else-if="panel === 'form'"
        data-testid="recover-form"
        class="flex flex-col gap-5"
        @submit.prevent="$f.submit()"
      >
        <EafFormValidationSummary :form="$f" />

        <Message severity="info" :closable="false">
          <p v-if="username" data-testid="recover-account">
            {{
              t(
                "eaf.auth.recoverPassword.account",
                "Account: {username}",
                "Konto: {username}",
                { username },
              )
            }}
          </p>
          <p>
            {{
              t(
                "eaf.auth.recoverPassword.linkOnce",
                "This link can only be used once.",
                "Z tego linku można skorzystać tylko raz.",
              )
            }}
          </p>
          <p v-if="validUntil" data-testid="recover-valid-until">
            {{
              t(
                "eaf.auth.recoverPassword.validUntil",
                "This link is valid until {date}.",
                "Ten link jest ważny do {date}.",
                { date: validUntil },
              )
            }}
          </p>
        </Message>

        <EafFormItem
          v-slot="{ id }"
          :field="$f.fields.newPassword"
          :label="
            t(
              'eaf.auth.recoverPassword.newPassword',
              'New Password',
              'Nowe hasło',
            )
          "
          :label-class="uiLabel"
        >
          <IconField :class="[uiInput]">
            <InputIcon class="pi pi-lock" />
            <Password
              v-model="$f.data.newPassword"
              :input-id="id"
              :placeholder="
                t(
                  'eaf.auth.recoverPassword.newPasswordPlaceholder',
                  'Enter new password',
                  'Wprowadź nowe hasło',
                )
              "
              :disabled="$f.loading.value"
              toggle-mask
              :feedback="true"
              class="w-full"
              input-class="w-full"
              autocomplete="new-password"
            />
          </IconField>
          <small class="text-surface-500">{{
            t(
              "eaf.auth.recoverPassword.minHint",
              "Minimum {min} characters required",
              "Minimalnie {min} znaków wymaganych",
              { min },
            )
          }}</small>
        </EafFormItem>

        <EafFormItem
          v-slot="{ id }"
          :field="$f.fields.confirmPassword"
          :label="
            t(
              'eaf.auth.recoverPassword.confirmPassword',
              'Confirm Password',
              'Potwierdź hasło',
            )
          "
          :label-class="uiLabel"
        >
          <IconField :class="[uiInput]">
            <InputIcon class="pi pi-lock" />
            <Password
              v-model="$f.data.confirmPassword"
              :input-id="id"
              :placeholder="
                t(
                  'eaf.auth.recoverPassword.confirmPasswordPlaceholder',
                  'Confirm new password',
                  'Potwierdź nowe hasło',
                )
              "
              :disabled="$f.loading.value"
              toggle-mask
              :feedback="false"
              class="w-full"
              input-class="w-full"
              autocomplete="new-password"
            />
          </IconField>
        </EafFormItem>

        <Button
          type="submit"
          data-testid="recover-submit"
          :label="texts.submit"
          :loading="$f.loading.value"
          :class="['w-full', uiButton]"
          size="large"
        />

        <div class="text-center">
          <Button
            :label="
              t(
                'eaf.auth.recoverPassword.backToLogin',
                'Back to Login',
                'Wróć do logowania',
              )
            "
            link
            :disabled="$f.loading.value"
            @click="goToLogin"
          />
        </div>
      </form>

      <div
        v-else-if="panel === 'success'"
        data-testid="recover-success"
        class="flex flex-col gap-5"
      >
        <Message severity="success" :closable="false">
          {{ texts.success }}
        </Message>
        <Button
          :label="
            t(
              'eaf.auth.recoverPassword.goToLogin',
              'Go to Login',
              'Przejdź do logowania',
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
