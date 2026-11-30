<script setup lang="ts">
import Breadcrumb from "primevue/breadcrumb";
import type { MenuItem } from "primevue/menuitem";
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import { useBreadcrumbStore } from "../stores/useBreadcrumbStore";
import { useScopedI18n } from "../composables/useScopedI18n";
import { menuLabel } from "../utils/menuLabel";
import type { TrailEntry } from "../utils/breadcrumbTrail";

/**
 * Where the page is, in the header: its menu group, its menu page and the pages above it, every one leading
 * back to where it was left. A long trail keeps its start and its last pages. Narrow screens get a single
 * "back" to the page above.
 */
const breadcrumb = useBreadcrumbStore();
const i18n = useI18n({ useScope: "global" });
const { t } = useScopedI18n();

/** Pages shown before the "…" and after it, on a long trail. */
const HEAD = 1;
const TAIL = 2;

/** The header draws the trail on its own background, with no padding of its own. */
const tokens = {
  root: { padding: "0", background: "transparent", gap: "0.375rem" },
};

interface Crumb extends MenuItem {
  label: string;
  /** Where it leads; none for the page the user is on, the group and the "…" */
  to?: string;
  /** The page the user is on */
  current?: boolean;
  /** Pages give way to a narrow header by cutting their name, the group and the "…" keep theirs */
  class: string;
}

function labelOf(entry: TrailEntry): string {
  if (entry.menuPath) {
    const menu = breadcrumb.menuItemOf(entry.menuPath);
    if (menu) return menuLabel(i18n, menu.item);
  }
  return entry.label ?? entry.titleLabel ?? "";
}

const group = computed(() => {
  const start = breadcrumb.trail[0];
  const menu = start?.menuPath
    ? breadcrumb.menuItemOf(start.menuPath)
    : undefined;
  return menu ? menuLabel(i18n, menu.group) : null;
});

/** The named pages of the trail, the last one being the page the user is on. */
const pages = computed<Crumb[]>(() =>
  breadcrumb.trail
    .map((entry, index, trail) => {
      const current = index === trail.length - 1;
      return {
        label: labelOf(entry),
        to: current ? undefined : entry.fullPath,
        current,
        class: "min-w-0",
      };
    })
    .filter((page) => page.label),
);

const items = computed<Crumb[]>(() => {
  const shown =
    pages.value.length > HEAD + TAIL + 1
      ? [
          ...pages.value.slice(0, HEAD),
          { label: "…", class: "shrink-0" },
          ...pages.value.slice(-TAIL),
        ]
      : pages.value;
  return group.value
    ? [{ label: group.value, class: "shrink-0" }, ...shown]
    : shown;
});

const back = computed(() => pages.value.at(-2));
</script>

<template>
  <div v-if="pages.length" class="min-w-0" data-testid="breadcrumb">
    <!-- Narrow screens: back to the page above. -->
    <RouterLink
      v-if="back?.to"
      :to="back.to"
      class="flex max-w-[60vw] items-center gap-1 text-sm text-eaf-ink-muted no-underline hover:text-eaf-ink md:hidden"
      data-testid="breadcrumb-back"
    >
      <i class="pi pi-angle-left shrink-0" aria-hidden="true" />
      <span class="truncate">{{ back.label }}</span>
    </RouterLink>

    <Breadcrumb
      :model="items"
      :dt="tokens"
      :aria-label="t('breadcrumb', 'Breadcrumb', 'Ścieżka')"
      class="hidden min-w-0 text-sm md:block"
    >
      <template #separator>
        <i class="pi pi-angle-right text-xs text-eaf-ink-muted" />
      </template>
      <!-- PrimeVue types the label loosely; ours is always a string -->
      <template #item="{ item }">
        <RouterLink
          v-if="item.to"
          :to="item.to"
          :title="item.label as string"
          class="block max-w-60 truncate text-eaf-ink-muted no-underline hover:text-eaf-ink hover:underline"
          data-testid="breadcrumb-link"
        >
          {{ item.label }}
        </RouterLink>
        <span
          v-else-if="item.current"
          class="block truncate font-semibold text-eaf-ink"
          :title="item.label as string"
          aria-current="page"
        >
          {{ item.label }}
        </span>
        <span v-else class="block text-eaf-ink-muted">{{ item.label }}</span>
      </template>
    </Breadcrumb>
  </div>
</template>
