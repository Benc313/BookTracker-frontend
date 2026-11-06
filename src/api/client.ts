import createClient, { type Middleware } from "openapi-fetch";
import type { paths } from "./schema";

export type AuthTokenGetter = (options?: {
  skipCache?: boolean;
}) => Promise<string | null>;

let currentTokenGetter: AuthTokenGetter | null = null;

/** Called from the Clerk bridge inside the signed-in app. */
export function setAuthTokenGetter(getter: AuthTokenGetter | null): void {
  currentTokenGetter = getter;
}

const fromEnv = import.meta.env.VITE_API_URL ?? "http://localhost:8010";
export const apiBaseUrl = fromEnv.replace(/\/+$/, "");

const getStoredToken: AuthTokenGetter = async (options) =>
  currentTokenGetter ? currentTokenGetter(options) : null;

/** Weak keys, so tracking clients never keeps them (or their state) alive. */
const retainedState = new WeakMap<object, () => number>();

/**
 * Builds the one HTTP client the app uses. A middleware attaches the Clerk
 * session token and, when the API answers 401, asks Clerk for a fresh token
 * (skipping its cache) and retries the request exactly once.
 */
export function createApiClient(getToken: AuthTokenGetter = getStoredToken) {
  // Body-bearing requests must be cloned before fetch consumes them so a 401
  // retry can send the same payload again. The middleware `id` is unique per
  // request, which keeps concurrent requests apart.
  //
  // Every completion path must delete its own entry: a long-lived PWA would
  // otherwise grow these maps forever (network errors and thrown middleware
  // never reach the happy path of `onResponse`).
  const replayRequests = new Map<string, Request>();
  const retriedRequests = new Set<string>();

  const forget = (id: string) => {
    replayRequests.delete(id);
    retriedRequests.delete(id);
  };

  const authMiddleware: Middleware = {
    async onRequest({ request, id }) {
      const token = await getToken();
      if (token) {
        request.headers.set("Authorization", `Bearer ${token}`);
      }
      replayRequests.set(id, request.clone());
      return request;
    },

    async onResponse({ response, id, options }) {
      const replay = replayRequests.get(id);

      if (response.status !== 401 || retriedRequests.has(id) || !replay) {
        forget(id);
        return response;
      }

      retriedRequests.add(id);

      try {
        const token = await getToken({ skipCache: true });
        if (!token) {
          return response;
        }

        replay.headers.set("Authorization", `Bearer ${token}`);
        const fetcher = options.fetch ?? globalThis.fetch;
        return await fetcher(replay);
      } finally {
        forget(id);
      }
    },

    onError({ id }) {
      forget(id);
    },
  };

  const client = createClient<paths>({ baseUrl: apiBaseUrl });
  client.use(authMiddleware);
  retainedState.set(client, () => replayRequests.size + retriedRequests.size);
  return client;
}

/**
 * Test-only introspection: how many per-request middleware entries this client
 * still retains. Always 0 once a request has completed, however it completed.
 */
export function getRetainedRequestCount(client: object): number {
  return retainedState.get(client)?.() ?? 0;
}

/** Shared client; its token getter is installed by the Clerk bridge. */
export const api = createApiClient();
