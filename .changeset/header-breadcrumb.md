---
"@eappflow/ui-shell": minor
---

The header shows the way the user came to the page: the menu group, the menu page they started at and every page after it, each leading back to where it was left (its tab and filters included). A page reached from a link hangs under the menu page its path starts with, or under `meta.breadcrumbParent`. Going up to a page whose path starts the current one's (a record's page from its subpage) replaces the subpage instead of adding a step. Pages name themselves with the new `useBreadcrumb(label)`, else by their tab's title. Narrow screens get a single "back" to the page before.
