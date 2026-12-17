import type { CreateClientConfig } from '@/lib/api/client.gen';

const MOCK_API = process.env.NEXT_PUBLIC_MOCK_API === 'true';

/**
 * Canned responses used when the backend is unreachable (e.g. network-blocked).
 * Enable by setting `NEXT_PUBLIC_MOCK_API=true` in `.env.local`.
 *
 * Only the endpoints needed to render the app shell are mocked; everything else
 * still hits the real backend. The artwork editor opened at `/artwork/editor`
 * (no id) makes no other API calls, so this is enough to work on it offline.
 */
const MOCK_RESPONSES: Record<string, () => unknown> = {
  '/api/auth/me': () => ({
    data: { shopId: 1, shopDomain: 'mock-dev.myshopify.com' },
    message: 'OK (mock)',
    timestamp: new Date().toISOString(),
  }),
};

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

const mockFetch: typeof fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const pathname = (() => {
    try {
      return new URL(url, 'http://localhost').pathname;
    } catch {
      return url;
    }
  })();

  const handler = MOCK_RESPONSES[pathname];
  if (handler) return jsonResponse(handler());

  // Not mocked: fall through to the real network (will fail if blocked).
  return fetch(input, init);
};

export const createClientConfig: CreateClientConfig = (config) => ({
  ...config,
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000',
  ...(MOCK_API ? { fetch: mockFetch } : {}),
});
