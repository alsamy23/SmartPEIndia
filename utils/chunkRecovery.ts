/**
 * Stale lazy-chunk recovery.
 *
 * After a deploy, an already-open phone tab (or a service-worker cached
 * shell) can reference a hashed asset that no longer exists, e.g.
 * "Failed to fetch dynamically imported module: .../FitnessReports-abc.js".
 * The fix is one automatic cache-clear + reload — never a scary error
 * screen, and never a reload loop (sessionStorage guard).
 */
const GUARD_KEY = 'smartpe_chunk_recovery_at';
const GUARD_WINDOW_MS = 5 * 60 * 1000;

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message : String((error as any)?.message || error || '');
  return /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|chunkloaderror|loading chunk .* failed|failed to load module script/i.test(
    message,
  );
}

/** True when we already auto-reloaded recently — do not loop. */
export function recoveryAlreadyTried(now: number = Date.now()): boolean {
  try {
    const last = Number(sessionStorage.getItem(GUARD_KEY) || 0);
    return last > 0 && now - last < GUARD_WINDOW_MS;
  } catch {
    return false;
  }
}

function markRecovery(now: number = Date.now()): void {
  try {
    sessionStorage.setItem(GUARD_KEY, String(now));
  } catch {
    /* private mode — reload still helps */
  }
}

/**
 * Clear service-worker caches, drop the old worker, and reload once so the
 * phone fetches the fresh shell + fresh hashed chunks. Returns false when
 * the guard says we just tried (caller should show a manual refresh button).
 */
export async function recoverFromStaleChunk(): Promise<boolean> {
  if (recoveryAlreadyTried()) return false;
  markRecovery();
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    /* ignore — reload anyway */
  }
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
  } catch {
    /* ignore — reload anyway */
  }
  window.location.reload();
  return true;
}
