<script setup lang="ts">
import { computed, inject, onMounted, useTemplateRef, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import Menu from "primevue/menu";
import type { MenuItem } from "primevue/menuitem";
import type { EafMenuItem } from "../types";
import { useEafNavigation } from "../composables/useEafNavigation";
import { APP_CONFIG_KEY } from "../services/interfaces";
import { useUserPreferencesStore } from "../stores/useUserPreferencesStore";
import { useLayoutStore } from "../stores/useLayoutStore";
import { useScopedI18n } from "../composables/useScopedI18n";
import PinIcon from "./PinIcon.vue";
import { menuLabel } from "../utils/menuLabel";
import { activeMenuPath } from "../utils/activeMenuPath";
import { scrollToCenter } from "../utils/scrollToCenter";

const route = useRoute();
const router = useRouter();
const navigation = useEafNavigation();
const i18n = useI18n({ useScope: "global" });
const { t: shellT } = useScopedI18n();

const appConfig = inject(APP_CONFIG_KEY, { name: "App", version: "0.0.0" });
// The host's own classes for the menu's parts
const hostClasses = appConfig.classes?.layout?.authorized?.menu;
const preferences = useUserPreferencesStore();
const layout = useLayoutStore();
const nav = useTemplateRef<HTMLElement>("nav");

const props = defineProps<{
  compact?: boolean;
  search?: string;
}>();

// Not while loading: a pin then would show the user's pins as not there
const showPins = computed(() => !props.compact && !preferences.loading);

const emit = defineEmits<{
  "item-click": [item: EafMenuItem];
}>();

const normalizedSearch = computed(() =>
  props.compact ? "" : (props.search ?? "").trim().toLowerCase(),
);

const menuModel = computed(() => {
  const query = normalizedSearch.value;

  if (query) {
    // Search across all items — including folded groups — and keep matches expanded.
    // Pinned items are hidden while searching so results aren't duplicated or unrelated.
    return navigation.visibleMenuModules
      .map((module) => ({
        groupKey: module.name,
        label: label(module),
        collapsed: false,
        searching: true,
        items: module.items.filter((item) =>
          label(item).toLowerCase().includes(query),
        ),
      }))
      .filter((module) => module.items.length > 0);
  }

  const groups = navigation.visibleMenuModules.map((module) =>
    group(module.name, label(module), module.items),
  );

  // From the modules, not the groups: a folded group has no items in the model
  const pinned = navigation.visibleMenuModules
    .flatMap((module) => module.items)
    .filter((item) => isPinned(item.path));
  // Never folded, so no key
  return pinned.length || preferences.loading
    ? [
        {
          label: shellT("menu_pinned", "Pinned", "Przypięte"),
          items: pinned,
          // A pin to a source's item shows once the source has loaded
          loading: preferences.loading || navigation.loadingMenuSources,
        },
        ...groups,
      ]
    : groups;
});

function openFirstMatch(): boolean {
  if (!normalizedSearch.value) return false;
  const firstItem = menuModel.value[0]?.items?.[0];
  if (!firstItem) return false;
  const item = asEafMenuItem(firstItem);
  router.push(item.path);
  emit("item-click", item);
  return true;
}

defineExpose({ openFirstMatch });

// Folding is remembered by the module's group name, not the label, which changes
// with the language. A folded group keeps its header (on the rail a divider) and the active item.
function group(key: string, groupLabel: string, items: EafMenuItem[]) {
  const collapsed = layout.collapsedMenuGroups.includes(key);
  return {
    groupKey: key,
    label: groupLabel,
    collapsed,
    items: collapsed ? items.filter(isActive) : items,
  };
}

function isPinned(path: string): boolean {
  return preferences.pinnedPages.includes(path);
}

const menuPaths = computed(() =>
  navigation.visibleMenuModules.flatMap((m) => m.items.map((i) => i.path)),
);

const activePath = computed(() => activeMenuPath(route.path, menuPaths.value));

function isActive(item: MenuItem): boolean {
  return activePath.value === item.path;
}

if (appConfig.authorized?.menu?.scrollToActiveItem) {
  const scrollToActive = () =>
    scrollToCenter(
      nav.value?.querySelector<HTMLElement>('[aria-current="page"]'),
    );
  watch(activePath, scrollToActive, { flush: "post" });
  onMounted(scrollToActive);
}

function label(entry: { name: string; nameKey?: string }): string {
  return menuLabel(i18n, entry);
}

// Menu isn't generic, so its #item slot types `item` as PrimeVue's MenuItem,
// even though menuModel only ever holds EafMenuItem objects.
function asEafMenuItem(item: MenuItem): EafMenuItem {
  return item as EafMenuItem;
}
</script>

<template>
  <nav ref="nav" aria-label="Main" :data-compact="compact ? 'true' : 'false'">
    <p
      v-if="normalizedSearch && menuModel.length === 0"
      data-testid="menu-search-empty"
      class="px-3 py-4 text-center text-xs text-muted-color"
    >
      {{ shellT("menu_no_results", "No matching items", "Brak wyników") }}
    </p>
    <Menu
      v-else
      :model="menuModel"
      class="w-full min-w-0! border-none! bg-transparent!"
      :class="hostClasses?.root"
    >
      <template #submenulabel="{ item }">
        <!-- Compact: the group name gives way to a divider of the same height, so nothing shifts on expand.
             A folded group is the divider alone. -->
        <span
          v-if="compact"
          class="flex h-4 items-center justify-center"
          :class="hostClasses?.['group-label']"
        >
          <!-- As wide as the item icons below, on the same axis -->
          <span class="h-px w-5 shrink-0 bg-eaf-card-border" />
          <span class="sr-only">{{ item.label }}</span>
        </span>
        <!-- While searching, groups stay expanded without altering saved folded state -->
        <span
          v-else-if="item.searching"
          class="flex h-4 items-center text-[0.65625rem] uppercase tracking-[0.7px] whitespace-nowrap"
          :class="hostClasses?.['group-label']"
        >
          {{ item.label }}
        </span>
        <!-- The whole header folds and unfolds the group -->
        <button
          v-else-if="item.groupKey"
          type="button"
          :aria-expanded="!item.collapsed"
          class="flex h-4 w-full cursor-pointer items-center text-[0.65625rem] uppercase tracking-[0.7px] whitespace-nowrap"
          :class="hostClasses?.['group-label']"
          @click="layout.toggleMenuGroup(item.groupKey)"
        >
          {{ item.label }}
          <!-- `!`: PrimeVue's unlayered .pi sets the icon size, beating the utilities -->
          <i
            class="pi ml-auto text-xs!"
            :class="item.collapsed ? 'pi-chevron-right' : 'pi-chevron-down'"
          />
        </button>
        <!-- Pinned: never folds -->
        <span
          v-else
          class="flex h-4 items-center text-[0.65625rem] uppercase tracking-[0.7px] whitespace-nowrap"
          :class="hostClasses?.['group-label']"
        >
          <PinIcon filled class="mr-1.5 text-sm" />
          {{ item.label }}
          <i v-if="item.loading" class="pi pi-spinner pi-spin ml-2 text-xs" />
        </span>
      </template>

      <template #item="{ item, props: itemProps }">
        <div class="group relative">
          <RouterLink
            :to="item.path"
            v-bind="itemProps.action"
            :aria-current="isActive(item) ? 'page' : undefined"
            class="flex items-center w-full min-w-0! text-[0.8125rem] font-medium"
            :class="[
              // The rail is narrower than the icon: centring keeps it on the rail's axis
              compact && 'justify-center',
              // Room for the pin, so a long label truncates before it
              showPins && 'pr-8!',
              hostClasses?.item,
              isActive(item) && [
                'font-semibold bg-eaf-highlight',
                hostClasses?.['item-active'],
              ],
            ]"
            @click="emit('item-click', asEafMenuItem(item))"
          >
            <!-- 1lh: a label line tall, so the row keeps its height once the label is gone -->
            <span
              v-if="item.icon"
              class="flex shrink-0 items-center justify-center w-5 h-[1lh]"
            >
              <i
                :class="[item.icon, isActive(item) && 'text-primary']"
                class="text-lg opacity-90"
              />
            </span>
            <!-- Compact keeps the label for screen readers, the icon stays put -->
            <span :class="compact ? 'sr-only' : 'truncate'">{{
              label(asEafMenuItem(item))
            }}</span>
          </RouterLink>
          <!-- Beside the link, not in it: a button inside an <a> isn't valid HTML.
               Shown on hover or focus only. -->
          <button
            v-if="showPins"
            type="button"
            :aria-pressed="isPinned(item.path)"
            :aria-label="shellT('menu_pin', 'Pin', 'Przypnij')"
            class="absolute inset-y-0 right-2 flex cursor-pointer items-center px-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            @click.stop="preferences.togglePin(item.path)"
          >
            <!-- An unpinned page's pin is tilted, outlined and muted -->
            <PinIcon
              :filled="isPinned(item.path)"
              class="text-sm"
              :class="
                isPinned(item.path)
                  ? 'text-primary'
                  : 'rotate-45 text-muted-color'
              "
            />
          </button>
        </div>
      </template>
    </Menu>
  </nav>
</template>
