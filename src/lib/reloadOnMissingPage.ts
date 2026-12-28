const KEY = 'terravest_page_reload';
const COOLDOWN_MS = 30_000;

/**
 * Each page is a separate file whose name changes with every release. A tab left open during
 * a release, or a dropped connection, can fail to fetch one: reload once to get current names.
 * The cooldown stops a reload loop; after that, PageBoundary shows its message.
 */
export function reloadOnMissingPage() {
  window.addEventListener('vite:preloadError', () => {
    try {
      const last = Number(sessionStorage.getItem(KEY) ?? 0);
      if (!navigator.onLine || Date.now() - last < COOLDOWN_MS) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      return; // Without storage there is no way to prevent a loop.
    }
    window.location.reload();
  });
}
