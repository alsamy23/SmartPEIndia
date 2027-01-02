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
const GUARD_WINDOW_MS = 60 * 1000;
const CLEANUP_TIMEOUT_MS = 1200;
let recoveryInFlight: Promise<boolean> | null = null;

/** Hashed chunk name from an error message, so each deploy gets its own recovery. */
export function chunkNameFromError(error: unknown): string {
  const message =
    error instanceof Error ? error.message : String((error as any)?.message || error || '');
  const match = message.match(/([A-Za-z0-9_-]+-[A-Za-z0-9_-]{6,}\.js)/);
  return match ? match[1] : 'unknown-chunk';
}

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message : String((error as any)?.message || error || '');
  return /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|chunkloaderror|loading chunk .* failed|failed to load module script/i.test(
    message,
  );
}

/**
 * Mixed old/new bundle on a returning phone: the shell and a lazy chunk
 * come from different deploys, so minified bindings line up wrong and the
 * first render dies with e.g. "Cannot access 'f' before initialization"
 * (seen 2027-01-02 on /physical-development, signed-in Android Chrome,
 * while the same live page loaded fine fresh). Same cure as a stale
 * chunk: clear caches + one guarded reload to the fresh shell. The
 * session guard prevents a loop if a fresh bundle ever has a real TDZ.
 */
export function isStaleBundleError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message : String((error as any)?.message || error || '');
  return (
    isChunkLoadError(error) ||
    /cannot access ['‘’]?[A-Za-z_$][\w$]*['‘’]? before initialization/i.test(message) ||
    /does not provide an export named/i.test(message)
  );
}

/** True when we already auto-reloaded recently — do not loop. */
export function recoveryAlreadyTried(chunk = 'unknown-chunk', now: number = Date.now()): boolean {
  try {
    const raw = sessionStorage.getItem(GUARD_KEY) || '';
    const [savedChunk, savedAt] = raw.split('@');
    // Only the SAME stale chunk inside the window is a loop. A different
    // chunk (next deploy minutes later) must recover again — the old
    // time-only guard blocked that and left teachers on the error screen.
    return savedChunk === chunk && Number(savedAt) > 0 && now - Number(savedAt) < GUARD_WINDOW_MS;
  } catch {
    return false;
  }
}

export function withTimeout<T>(promise: Promise<T>, ms = CLEANUP_TIMEOUT_MS): Promise<T | undefined> {
  return Promise.race([
    promise,
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), ms)),
  ]);
}

export function buildCacheBustUrl(href: string, now: number = Date.now()): string {
  const url = new URL(href);
  url.searchParams.set('app-update', String(now));
  return url.toString();
}

function markRecovery(chunk: string, now: number = Date.now()): void {
  try {
    sessionStorage.setItem(GUARD_KEY, `${chunk}@${now}`);
  } catch {
    /* private mode — reload still helps */
  }
}

/**
 * Clear service-worker caches, drop the old worker, and reload once so the
 * phone fetches the fresh shell + fresh hashed chunks. Returns false when
 * the guard says we just tried (caller should show a manual refresh button).
 */
export async function recoverFromStaleChunk(
  error?: unknown,
  opts?: { force?: boolean },
): Promise<boolean> {
  if (recoveryInFlight && !opts?.force) return recoveryInFlight;
  const run = (async (): Promise<boolean> => {
    const chunk = chunkNameFromError(error) === 'unknown-chunk' && error ? `tdz-${String((error as any)?.message || error).slice(0, 60)}` : chunkNameFromError(error);
    if (!opts?.force && recoveryAlreadyTried(chunk)) return false;
    markRecovery(chunk);

    // Cleanup must never trap a teacher on an update screen. Some Android
    // browsers can leave Cache Storage / service-worker promises pending;
    // race the whole cleanup against a short timeout, then navigate anyway.
    const cleanup = (async () => {
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((key) => caches.delete(key)));
        }
      } catch { /* reload anyway */ }
      try {
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map((reg) => reg.unregister()));
        }
      } catch { /* reload anyway */ }
    })();
    await withTimeout(cleanup);

    // Cache-busting navigation forces a fresh shell instead of a stale one.
    window.location.replace(buildCacheBustUrl(window.location.href));
    return true;
  })();
  recoveryInFlight = run;
  try {
    return await run;
  } finally {
    if (recoveryInFlight === run) recoveryInFlight = null;
  }
}
