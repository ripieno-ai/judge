const MAX_DELAY_MS = 30_000;

/** Returns the delay before the next attempt, in milliseconds. Never throws. */
export function nextRetryDelay(attempt: number): number {
  // The provider's rate limit resets every second; the jitter spreads clients
  // that failed together so they do not retry together.
  const jitterMs = Math.random() * 1000;

  return Math.min(2 ** attempt * 250 + jitterMs, MAX_DELAY_MS);
}
