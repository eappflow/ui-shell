<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import InputText from "primevue/inputtext";
import IconField from "primevue/iconfield";
import InputIcon from "primevue/inputicon";
import { useScopedI18n } from "../composables/useScopedI18n";

const model = defineModel<string>({ default: "" });

withDefaults(
  defineProps<{
    showShortcut?: boolean;
  }>(),
  {
    showShortcut: false,
  },
);

const emit = defineEmits<{
  focus: [];
  blur: [];
  submit: [];
}>();

const { t: shellT } = useScopedI18n();
const container = useTemplateRef<HTMLElement>("container");
const focused = ref(false);

const shortcutLabel = computed(() => {
  if (typeof navigator === "undefined") return "Ctrl+K";
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } })
      .userAgentData?.platform ??
    navigator.platform ??
    "";
  return /mac/i.test(platform) ? "⌘K" : "Ctrl+K";
});

function getInput(): HTMLInputElement | null {
  return container.value?.querySelector("input") ?? null;
}

function focus(): void {
  const input = getInput();
  if (!input) return;
  input.focus();
  input.select();
}

function blur(): void {
  getInput()?.blur();
}

function handleFocus(): void {
  focused.value = true;
  emit("focus");
}

function handleBlur(): void {
  focused.value = false;
  emit("blur");
}

function handleClear(): void {
  model.value = "";
  focus();
}

function handleEscape(): void {
  if (model.value) {
    model.value = "";
  } else {
    blur();
  }
}

defineExpose({ focus, blur });
</script>

<template>
  <div ref="container" class="relative">
    <IconField class="w-full">
      <InputIcon class="pi pi-search text-xs!" />
      <InputText
        v-model="model"
        data-testid="menu-search-input"
        size="small"
        fluid
        :placeholder="shellT('menu_search', 'Search...', 'Szukaj...')"
        :aria-label="
          shellT('menu_search_label', 'Search menu', 'Szukaj w menu')
        "
        :class="showShortcut && !model && !focused ? 'pr-14!' : 'pr-8!'"
        @focus="handleFocus"
        @blur="handleBlur"
        @keydown.escape.stop="handleEscape"
        @keydown.enter.prevent="emit('submit')"
      />
    </IconField>

    <button
      v-if="model"
      type="button"
      data-testid="menu-search-clear"
      class="absolute inset-y-0 right-2 flex cursor-pointer items-center px-1 text-muted-color hover:text-eaf-ink"
      :aria-label="
        shellT('menu_search_clear', 'Clear search', 'Wyczyść wyszukiwanie')
      "
      @mousedown.prevent
      @click="handleClear"
    >
      <i class="pi pi-times text-xs!" />
    </button>

    <kbd
      v-else-if="showShortcut && !focused"
      aria-hidden="true"
      class="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-eaf-card-border px-1.5 py-0.5 font-sans text-[0.65rem] leading-none text-muted-color"
    >
      {{ shortcutLabel }}
    </kbd>
  </div>
</template>
