---
"@eappflow/ui-shell": minor
---

Fix the sidebar to keep a record's list page highlighted when the user navigates to the record (`/area-managers/7` keeps `/area-managers` active). A configurable option (`authorized.menu.scrollToActiveItem`) scrolls the sidebar to centre the active item. Exports the new `EafMenuConfig` and `EafAuthorizedAreaConfig` types.
