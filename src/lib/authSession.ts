let inMemorySessionToken: string | null = null;
let interceptorInstalled = false;

export function getSessionToken(): string | null {
  return inMemorySessionToken && inMemorySessionToken.trim() ? inMemorySessionToken.trim() : null;
}

export function setSessionToken(token?: string | null): void {
  if (token && typeof token === "string" && token.trim()) {
    inMemorySessionToken = token.trim();
  }
}

export function clearSessionToken(): void {
  inMemorySessionToken = null;
}

export function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const baseFetch = window.fetch.bind(window);
  try {
    const token = getSessionToken();
    if (!token) {
      return baseFetch(input, init);
    }

    const rawUrl =
      typeof input === "string"
        ? input
        : input instanceof URL
        ? input.toString()
        : input.url;

    const parsedUrl = new URL(rawUrl, window.location.origin);
    const isSameOriginApi =
      parsedUrl.origin === window.location.origin &&
      parsedUrl.pathname.startsWith("/api/");

    if (!isSameOriginApi) {
      return baseFetch(input, init);
    }

    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined)
    );
    if (!headers.has("Authorization") && !headers.has("authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    if (input instanceof Request) {
      const nextReq = new Request(input, { ...init, headers });
      return baseFetch(nextReq);
    }

    return baseFetch(input, { ...init, headers });
  } catch {
    return baseFetch(input, init);
  }
}

/**
 * Installs a lightweight fetch interceptor on window.fetch so every same-origin
 * /api/* request automatically carries the signed HMAC Bearer session token
 * from the in-memory session store.
 * Uses Object.defineProperty because Window.prototype.fetch (and some proxy shims)
 * exposes a getter-only accessor that throws on direct assignment in strict mode.
 */
export function installAuthFetchInterceptor(): void {
  if (typeof window === "undefined" || interceptorInstalled) return;
  interceptorInstalled = true;

  const originalFetch = window.fetch.bind(window);
  const wrappedFetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    try {
      const token = getSessionToken();
      if (!token) {
        return originalFetch(input, init);
      }

      const rawUrl =
        typeof input === "string"
          ? input
          : input instanceof URL
          ? input.toString()
          : input.url;

      const parsedUrl = new URL(rawUrl, window.location.origin);
      const isSameOriginApi =
        parsedUrl.origin === window.location.origin &&
        parsedUrl.pathname.startsWith("/api/");

      if (!isSameOriginApi) {
        return originalFetch(input, init);
      }

      const headers = new Headers(
        init?.headers ?? (input instanceof Request ? input.headers : undefined)
      );
      if (!headers.has("Authorization") && !headers.has("authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      if (input instanceof Request) {
        const nextReq = new Request(input, { ...init, headers });
        return originalFetch(nextReq);
      }

      return originalFetch(input, { ...init, headers });
    } catch {
      return originalFetch(input, init);
    }
  };

  try {
    const desc = Object.getOwnPropertyDescriptor(window, "fetch");
    if (!desc || desc.configurable) {
      Object.defineProperty(window, "fetch", {
        value: wrappedFetch,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    } else if (desc.writable) {
      (window as any).fetch = wrappedFetch;
    }
  } catch (err) {
    console.warn("Unable to patch window.fetch via defineProperty:", err);
  }
}
