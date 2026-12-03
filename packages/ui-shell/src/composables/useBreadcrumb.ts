import { toValue, watchEffect, type MaybeRefOrGetter } from "vue";
import { useRoute } from "vue-router";
import { useBreadcrumbStore } from "../stores/useBreadcrumbStore";
import { pageKey, pageRoutePath } from "../utils/breadcrumbTrail";

/**
 * Names the page in the header's breadcrumb, e.g. a record's name ("BeFit Bełchatów"), also where it shows
 * above another page later. A page without it is named by its tab's title.
 */
export function useBreadcrumb(label: MaybeRefOrGetter<string>): void {
  const breadcrumb = useBreadcrumbStore();
  const route = useRoute();
  // A page reused for another record names that one; a page being left names nothing
  const ownRoute = pageRoutePath(route);
  watchEffect(() => {
    const text = toValue(label);
    if (text && pageRoutePath(route) === ownRoute)
      breadcrumb.setLabel(pageKey(route), text);
  });
}
