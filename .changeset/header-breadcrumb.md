---
"@eappflow/ui-shell": minor
---

Add a breadcrumb to the app header. It shows where the page is: its menu group, its menu page and the visited pages above it by path, each leading back to where the user left it, with its tab and filters. A page belongs to the menu page its path starts with, or to the one set in `meta.breadcrumbParent`. Pages name themselves with the new `useBreadcrumb(label)`, else by their tab's title. On narrow screens the header shows a single link back to the page above.
