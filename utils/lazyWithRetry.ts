import { lazy, type ComponentType } from 'react';
import { isStaleBundleError, recoverFromStaleChunk } from './chunkRecovery.ts';

/**
 * React.lazy with one cache-busting retry. If a deploy invalidated the
 * hashed chunk this shell references, retry the import once; if it still
 * fails, run the stale-chunk recovery (clear caches + one reload to the
 * fresh shell) instead of showing an error screen.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      return await factory();
    } catch (firstError) {
      if (!isStaleBundleError(firstError)) throw firstError;
      try {
        // Small delay: the new deploy may still be propagating.
        await new Promise((resolve) => setTimeout(resolve, 800));
        return await factory();
      } catch (secondError) {
        const recovering = await recoverFromStaleChunk(secondError);
        if (recovering) {
          // Keep Suspense's quiet loading state while navigation happens;
          // throwing here is what flashed the scary APP UPDATED screen.
          return new Promise<never>(() => {});
        }
        throw secondError;
      }
    }
  });
}
