const STATUS_TIMEOUT_MS = 10_000;

export async function fetchStatus(baseUrl: string) {
  const response = await fetch(`${baseUrl}/v1/status`, {
    signal: AbortSignal.timeout(STATUS_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`status check returned ${response.status}`);

  return (await response.json()) as { healthy: boolean };
}
