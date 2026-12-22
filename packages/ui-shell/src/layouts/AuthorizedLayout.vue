<script setup lang="ts">
import { ref, computed, inject, watch, useTemplateRef } from "vue";
import { useRouter } from "vue-router";
import { onKeyStroke, until, useMediaQuery } from "@vueuse/core";
import Menu from "primevue/menu";
import Drawer from "primevue/drawer";
import Popover from "primevue/popover";
import Toast from "primevue/toast";
import ConfirmDialog from "primevue/confirmdialog";
import { useEafAuth } from "../composables/useEafAuth";
import { useEafLayout } from "../composables/useEafLayout";
import { APP_CONFIG_KEY } from "../services/interfaces";
import type { MenuItem as PrimeMenuItem } from "primevue/menuitem";
import AppMainMenu from "../components/AppMainMenu.vue";
import AppMenuSearch from "../components/AppMenuSearch.vue";
import AuthorizedEafLogo from "../components/AuthorizedEafLogo.vue";
import AppHeader from "../components/AppHeader.vue";
import AppSidebar from "../components/AppSidebar.vue";
import AppAside from "../components/AppAside.vue";
import AiChatPanel from "../components/chat/AiChatPanel.vue";
import { AI_CHAT_SERVICE_KEY } from "../services/interfaces";
import { useLayoutStore } from "../stores/useLayoutStore";
import {
  useEafMessageStore,
  EafActionValidationMessage,
} from "@eappflow/ui-shell-components";
import { useToast } from "primevue/usetoast";

const router = useRouter();
const auth = useEafAuth();
const layout = useEafLayout();
const appConfig = inject(APP_CONFIG_KEY, { name: "App", version: "0.0.0" });
const aiChatService = inject(AI_CHAT_SERVICE_KEY, null);
const layoutStore = useLayoutStore();
// Not next to the full-page chat, which is the same chat
const showAiChat = computed(
  () => aiChatService !== null && !layoutStore.chatPageOpen,
);
const messageStore = useEafMessageStore();
const toast = useToast();

// Sidebar state (collapsed state lives in the layout store so it persists)
const mobileSidebarVisible = ref(false);
const searchFocused = ref(false);
const isDesktop = useMediaQuery("(min-width: 768px)");
const desktopSearch =
  useTemplateRef<InstanceType<typeof AppMenuSearch>>("desktopSearch");
const mobileSearch =
  useTemplateRef<InstanceType<typeof AppMenuSearch>>("mobileSearch");
const desktopMenu =
  useTemplateRef<InstanceType<typeof AppMainMenu>>("desktopMenu");
const mobileMenu =
  useTemplateRef<InstanceType<typeof AppMainMenu>>("mobileMenu");

onKeyStroke(
  (e) => (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k",
  (e) => {
    e.preventDefault();
    void openMenuSearch();
  },
  { dedupe: true },
);

watch(mobileSidebarVisible, (visible) => {
  if (!visible) {
    layout.menuSearch = "";
  }
});

// Refs for overlay panels
const settingsPanel = ref();
const accountPanel = ref();

// Subscribe to message store and display toasts
watch(
  () => messageStore.messages.length,
  () => {
    if (messageStore.messages.length > 0) {
      const message = messageStore.messages[0];
      if (message) {
        toast.add(message);
      }
      messageStore.clearMessages();
    }
  },
);

// Settings menu items
const themeColors = computed<PrimeMenuItem[]>(() =>
  layout.availableColors.map((color) => ({
    label: color.charAt(0).toUpperCase() + color.slice(1),
    icon: "pi pi-circle-fill",
    style: { color: `var(--p-${color}-500)` },
    command: () => layout.setPrimaryColor(color),
  })),
);

const settingsMenuItems = computed<PrimeMenuItem[]>(() => [
  {
    label: "Dark Mode",
    icon: layout.darkMode ? "pi pi-moon" : "pi pi-sun",
    command: () => layout.toggleDarkMode(),
  },
  ...(themeColors.value.length > 0
    ? [
        { separator: true },
        {
          label: "Theme Color",
          icon: "pi pi-palette",
          items: themeColors.value,
        },
      ]
    : []),
]);

const accountMenuItems = computed<PrimeMenuItem[]>(() => [
  {
    label: auth.userName || "User",
    icon: "pi pi-user",
    disabled: true,
  },
  {
    separator: true,
  },
  {
    label: "Change Password",
    icon: "pi pi-key",
    command: () => router.push("/change-password"),
  },
  {
    separator: true,
  },
  {
    label: "Logout",
    icon: "pi pi-sign-out",
    command: () => handleLogout(),
  },
]);

// Methods
function toggleSidebar(): void {
  // The header's button is mobile-only, the desktop sidebar has its own
  mobileSidebarVisible.value = !mobileSidebarVisible.value;
}

function handleMenuItemClick(): void {
  mobileSidebarVisible.value = false;
  layout.menuSearch = "";
}

async function openMenuSearch(): Promise<void> {
  const target = isDesktop.value ? desktopSearch : mobileSearch;

  if (isDesktop.value) {
    searchFocused.value = true;
  } else {
    mobileSidebarVisible.value = true;
  }

  await until(target).toBeTruthy({ flush: "post", timeout: 1000 });
  target.value?.focus();
}

function handleDesktopSearchSubmit(): void {
  if (desktopMenu.value?.openFirstMatch()) {
    desktopSearch.value?.blur();
  }
}

function handleMobileSearchSubmit(): void {
  mobileMenu.value?.openFirstMatch();
}

async function handleLogout(): Promise<void> {
  await auth.logout();
  router.push("/login");
}
</script>

<template>
  <div class="min-h-screen flex">
    <!-- Global Toast and Confirm Dialog -->
    <Toast />
    <ConfirmDialog />

    <!-- Desktop Sidebar -->
    <AppSidebar
      :collapsed="layout.sidebarCollapsed"
      :keep-open="searchFocused"
      @toggle="layout.toggleSidebar()"
    >
      <!-- Logo Area -->
      <template #logo="{ compact }">
        <AuthorizedEafLogo :show-app-name="!compact" />
      </template>

      <!-- Sidebar Content -->
      <template #default="{ compact }">
        <div
          v-if="!compact"
          class="sticky -top-2 z-10 -mt-2 bg-eaf-card pt-2 pb-2"
        >
          <AppMenuSearch
            ref="desktopSearch"
            v-model="layout.menuSearch"
            show-shortcut
            @focus="searchFocused = true"
            @blur="searchFocused = false"
            @submit="handleDesktopSearchSubmit"
          />
        </div>
        <AppMainMenu
          ref="desktopMenu"
          :compact="compact"
          :search="layout.menuSearch"
        />
      </template>
    </AppSidebar>

    <!-- Mobile Sidebar -->
    <Drawer v-model:visible="mobileSidebarVisible" class="md:hidden">
      <template #header>
        <AuthorizedEafLogo :show-app-name="true" />
      </template>

      <AppMenuSearch
        ref="mobileSearch"
        v-model="layout.menuSearch"
        class="mb-2"
        @submit="handleMobileSearchSubmit"
      />
      <AppMainMenu
        ref="mobileMenu"
        :search="layout.menuSearch"
        @item-click="handleMenuItemClick"
      />
    </Drawer>

    <!-- Main Content Area -->
    <!-- Makes room for the open aside (as wide as --eaf-aside-width), header included, rather than hiding the page under it -->
    <div
      :class="[
        'flex-1 flex flex-col min-w-0 overflow-hidden h-screen bg-surface-50 dark:bg-surface-950 transition-[margin] duration-300 motion-reduce:transition-none [.eaf-aside-resizing_&]:transition-none',
        {
          'md:mr-[var(--eaf-aside-width)]':
            showAiChat && layoutStore.chatPanelOpen,
        },
      ]"
    >
      <!-- Header -->
      <AppHeader
        :ai-chat="showAiChat"
        @toggle-sidebar="toggleSidebar"
        @logout="handleLogout"
        @toggle-ai-chat="layoutStore.toggleChatPanel()"
      >
        <template #app-name>
          {{ appConfig.name }}
        </template>
      </AppHeader>

      <!-- Settings Overlay -->
      <Popover ref="settingsPanel">
        <Menu :model="settingsMenuItems" class="border-none" />
      </Popover>

      <!-- Account Overlay -->
      <Popover ref="accountPanel">
        <Menu :model="accountMenuItems" class="border-none" />
      </Popover>

      <div class="flex-1 overflow-y-auto flex flex-col">
        <!-- Page Content -->
        <main
          :class="[
            'flex-1 p-1 md:p-5',
            appConfig.classes?.layout?.authorized?.content?.root,
          ]"
        >
          <!-- Global Action Validation Message -->

          <div class="w-full max-w-4xl mx-auto px-1 md:px-4">
            <EafActionValidationMessage />
          </div>
          <router-view class="flex gap-2 flex-col" />
        </main>
      </div>
    </div>

    <AppAside v-if="showAiChat" v-model:open="layoutStore.chatPanelOpen">
      <AiChatPanel
        :open="layoutStore.chatPanelOpen"
        @close="layoutStore.chatPanelOpen = false"
      />
    </AppAside>
  </div>
</template>
