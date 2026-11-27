<script setup lang="ts">
import { onMounted, shallowRef, useTemplateRef, watchEffect } from "vue";
import { useAuthStore } from "../stores/useAuthStore";
import { useLayoutStore } from "../stores/useLayoutStore";
import { useScopedI18n } from "../composables/useScopedI18n";
import {
  loadGoogleIdentityServices,
  type GoogleAccountsId,
} from "../utils/googleIdentityServices";

const emit = defineEmits<{
  credential: [credential: string];
}>();

const authStore = useAuthStore();
const layoutStore = useLayoutStore();
const { locale } = useScopedI18n();

const container = useTemplateRef<HTMLDivElement>("container");
const googleAccountsId = shallowRef<GoogleAccountsId>();

onMounted(async () => {
  const clientId = authStore.googleSSOClientId;
  if (!clientId) return;
  try {
    const gis = await loadGoogleIdentityServices();
    gis.initialize({
      client_id: clientId,
      callback: ({ credential }) => emit("credential", credential),
    });
    googleAccountsId.value = gis;
  } catch (error) {
    console.error(error);
  }
});

// Drawn again in the new theme or language
watchEffect(() => {
  const el = container.value;
  if (!googleAccountsId.value || !el) return;
  el.replaceChildren();
  googleAccountsId.value.renderButton(el, {
    theme: layoutStore.darkMode ? "filled_black" : "outline",
    size: "large",
    width: el.offsetWidth,
    locale: locale.value,
  });
});
</script>

<template>
  <!-- Google's iframe is a light page: under the dark color scheme the browser would paint it a white background -->
  <div
    v-if="authStore.googleSSOClientId"
    ref="container"
    data-testid="google-sign-in-button"
    class="flex justify-center"
    style="color-scheme: light"
  />
</template>
