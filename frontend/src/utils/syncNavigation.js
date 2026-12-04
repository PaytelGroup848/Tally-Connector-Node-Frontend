/**
 * Navigate to the All Entries page with an optional pre-applied status filter.
 * Uses the app's history + popstate navigation convention.
 */
export function goToAllEntries(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  window.history.pushState({}, "", `/all-entries${query}`);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
