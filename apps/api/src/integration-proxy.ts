export async function forwardIntegration(
  pathAndQuery: string,
): Promise<{ status: number; body: string }> {
  const base = process.env.INTEGRATION_API_BASE ?? "http://localhost:3002";

  try {
    const response = await fetch(new URL(pathAndQuery, base), {
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    return { status: response.status, body: await response.text() };
  } catch {
    return {
      status: 502,
      body: JSON.stringify({ error: "Integration API is unavailable" }),
    };
  }
}
