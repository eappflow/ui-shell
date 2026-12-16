---
"@eappflow/ui-shell": patch
---

Redirect unmatched layout root (e.g. `/` with no index child route) to the first visible sidebar menu item, waiting for async `menuSources` if still loading. Expose `visibleMenuModules` from `useEafNavigation`.
