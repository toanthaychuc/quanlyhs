/**
 * Deduplicates concurrent cloud sync calls, applies a short TTL cooldown
 * to prevent burst refetches across mounted components/events, and throttles
 * tab-visibility/focus refresh handlers.
 */

const inFlightRequests = new Map();
const recentResults = new Map();

export async function runDedupedSync(key, fetcher, ttlMs = 5000) {
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const cached = recentResults.get(key);
  if (cached && ttlMs > 0 && Date.now() - cached.at < ttlMs) {
    return cached.value;
  }

  const promise = Promise.resolve()
    .then(fetcher)
    .then((value) => {
      if (ttlMs > 0) {
        recentResults.set(key, { at: Date.now(), value });
      }
      return value;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, promise);
  return promise;
}

export function invalidateSyncCache(keyOrPrefix) {
  if (!keyOrPrefix) return;
  for (const key of Array.from(recentResults.keys())) {
    if (key === keyOrPrefix || key.startsWith(keyOrPrefix)) {
      recentResults.delete(key);
    }
  }
}

export function createFocusVisibilityHandler(onRefresh, cooldownMs = 30000) {
  let lastTriggeredAt = 0;

  return () => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      return;
    }
    const now = Date.now();
    if (now - lastTriggeredAt < cooldownMs) {
      return;
    }
    lastTriggeredAt = now;
    onRefresh();
  };
}
