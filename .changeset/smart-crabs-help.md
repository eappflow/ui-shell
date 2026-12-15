---
"@eappflow/ui-shell": minor
---

Fix the sidebar to keep a record's list page highlighted when the user navigates to the record (`/area-managers/7` keeps `/area-managers` active), also in a folded group, which keeps showing its active item. An option (`authorized.menu.scrollToActiveItem`) scrolls the sidebar to put the active item in its middle when it changes, and when the app opens. Exports the new `EafMenuConfig` and `EafAuthorizedAreaConfig` types.
