import { toValue, watchEffect, type MaybeRefOrGetter } from "vue";
import { useRoute } from "vue-router";
import { useBreadcrumbStore } from "../stores/useBreadcrumbStore";
import { pageKey } from "../utils/breadcrumbTrail";

/**
 * Names the page in the header's breadcrumb, e.g. a record's name ("BeFit Bełchatów"), kept on the trail after
 * the user moves on, so the way back reads by name. A page without it is named by its tab's title.
 */
export function useBreadcrumb(label: MaybeRefOrGetter<string>): void {
  const breadcrumb = useBreadcrumbStore();
  const key = pageKey(useRoute());
  watchEffect(() => {
    const text = toValue(label);
    if (text) breadcrumb.setLabel(key, text);
  });
}
