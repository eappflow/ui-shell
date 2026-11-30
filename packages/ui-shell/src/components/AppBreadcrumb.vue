<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import { useBreadcrumbStore } from "../stores/useBreadcrumbStore";
import { useScopedI18n } from "../composables/useScopedI18n";
import { menuLabel } from "../utils/menuLabel";
import type { TrailEntry } from "../utils/breadcrumbTrail";

/**
 * The way the user came to the page, in the header: the menu group, the menu page they started at and each
 * page after it, every one leading back to where it was left. A long way keeps its start and its last pages.
 * Narrow screens get a single "back" to the page before.
 */
const breadcrumb = useBreadcrumbStore();
const i18n = useI18n({ useScope: "global" });
const { t } = useScopedI18n();

/** Pages shown before the "…" and after it, on a long way. */
const HEAD = 1;
const TAIL = 2;

interface Crumb {
  label: string;
  /** Where it leads; none for the page the user is on */
  to?: string;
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

const crumbs = computed<Crumb[]>(() =>
  breadcrumb.trail
    .map((entry, index, trail) => ({
      label: labelOf(entry),
      to: index < trail.length - 1 ? entry.fullPath : undefined,
    }))
    .filter((crumb) => crumb.label),
);

const shown = computed<(Crumb | null)[]>(() =>
  crumbs.value.length > HEAD + TAIL + 1
    ? [...crumbs.value.slice(0, HEAD), null, ...crumbs.value.slice(-TAIL)]
    : crumbs.value,
);

const back = computed(() => crumbs.value.at(-2));
</script>

<template>
  <nav
    v-if="crumbs.length"
    :aria-label="t('breadcrumb', 'Breadcrumb', 'Ścieżka')"
    class="min-w-0"
    data-testid="breadcrumb"
  >
    <!-- Narrow screens: back to the page before. -->
    <RouterLink
      v-if="back?.to"
      :to="back.to"
      class="flex max-w-[60vw] items-center gap-1 text-sm text-eaf-ink-muted no-underline hover:text-eaf-ink md:hidden"
      data-testid="breadcrumb-back"
    >
      <i class="pi pi-angle-left shrink-0" aria-hidden="true" />
      <span class="truncate">{{ back.label }}</span>
    </RouterLink>

    <ol
      class="m-0 hidden min-w-0 list-none items-center gap-1.5 p-0 text-sm md:flex"
    >
      <li v-if="group" class="shrink-0 text-eaf-ink-muted">
        {{ group }}
      </li>
      <template v-for="(crumb, index) in shown" :key="index">
        <li
          v-if="group || index > 0"
          class="shrink-0 text-eaf-ink-muted"
          aria-hidden="true"
        >
          <i class="pi pi-angle-right text-xs" />
        </li>
        <li v-if="!crumb" class="shrink-0 text-eaf-ink-muted">…</li>
        <li v-else-if="crumb.to" class="min-w-0">
          <RouterLink
            :to="crumb.to"
            :title="crumb.label"
            class="block max-w-60 truncate text-eaf-ink-muted no-underline hover:text-eaf-ink hover:underline"
            data-testid="breadcrumb-link"
          >
            {{ crumb.label }}
          </RouterLink>
        </li>
        <li
          v-else
          class="min-w-0 truncate font-semibold text-eaf-ink"
          :title="crumb.label"
          aria-current="page"
        >
          {{ crumb.label }}
        </li>
      </template>
    </ol>
  </nav>
</template>
