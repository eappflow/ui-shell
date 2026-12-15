<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  watch,
} from "vue";
import { RouterLink, useRoute } from "vue-router";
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

const route = useRoute();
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
}>();

// Not while loading: a pin then would show the user's pins as not there
const showPins = computed(() => !props.compact && !preferences.loading);

const emit = defineEmits<{
  "item-click": [item: EafMenuItem];
}>();

const menuModel = computed(() => {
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

// Folding is remembered by the module's group name, not the label, which changes
// with the language. A folded group keeps its header only, on the rail a divider.
function group(key: string, groupLabel: string, items: EafMenuItem[]) {
  const collapsed = layout.collapsedMenuGroups.includes(key);
  return {
    groupKey: key,
    label: groupLabel,
    collapsed,
    items: collapsed ? [] : items,
  };
}

function isPinned(path: string): boolean {
  return preferences.pinnedPages.includes(path);
}

/** All visible menu-item paths, for checking whether the current route is itself a menu page. */
const menuPaths = computed(() =>
  navigation.visibleMenuModules.flatMap((m) => m.items.map((i) => i.path)),
);

// A record's page keeps its list's item active, e.g. /area-managers/7 keeps /area-managers.
// A menu page uses exact match only, so /diagnostics/welcome doesn't also light up /diagnostics.
function isActive(item: MenuItem): boolean {
  if (route.path === item.path) return true;
  if (!route.path.startsWith(item.path + "/")) return false;
  // A menu page is active by exact match above; don't let a parent item claim it via prefix.
  if (menuPaths.value.includes(route.path)) return false;
  // If a more specific menu item also matches this route, it should be the active one.
  return !menuPaths.value.some(
    (p) => p !== item.path && route.path.startsWith(p + "/"),
  );
}

function scrollParent(element: HTMLElement): HTMLElement | undefined {
  for (
    let parent = element.parentElement;
    parent;
    parent = parent.parentElement
  ) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent;
  }
}

// The sidebar alone, not the page: scrollIntoView would move every scrolling ancestor.
// Not in a folded group: its items aren't rendered, so there's nothing to scroll to.
function scrollToActiveItem(): void {
  const item = nav.value?.querySelector<HTMLElement>('[aria-current="page"]');
  const container = item && scrollParent(item);
  if (!item || !container) return;

  const itemBox = item.getBoundingClientRect();
  const containerBox = container.getBoundingClientRect();
  const top =
    container.scrollTop +
    itemBox.top -
    containerBox.top -
    (containerBox.height - itemBox.height) / 2;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  container.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
}

// Once the new page has rendered: started alongside it, the animation stutters
let pendingScroll: (() => void) | undefined;
function scheduleScrollToActiveItem(): void {
  pendingScroll?.();
  if ("requestIdleCallback" in window) {
    const id = requestIdleCallback(scrollToActiveItem, { timeout: 500 });
    pendingScroll = () => cancelIdleCallback(id);
  } else {
    const id = setTimeout(scrollToActiveItem, 100);
    pendingScroll = () => clearTimeout(id);
  }
}

if (appConfig.authorized?.menu?.scrollToActiveItem) {
  watch(() => route.path, scheduleScrollToActiveItem, {
    flush: "post",
  });
  onMounted(scheduleScrollToActiveItem);
  onBeforeUnmount(() => pendingScroll?.());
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
    <Menu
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
