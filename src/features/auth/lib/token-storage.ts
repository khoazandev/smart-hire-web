/**
 * ═══════════════════════════════════════════════════════════
 *  Token & Session Cookie Storage
 *
 *  • Access token: kept in-memory + sessionStorage (tab-scoped,
 *    never persisted in long-lived localStorage or JS cookies).
 *  • Refresh token: stored in localStorage until backend moves
 *    refresh tokens to HttpOnly cookies.
 *  • Session routing cookie (`smarthire-session`): non-secret
 *    routing hint ({ role, isNewUser }) for Next.js proxy with
 *    SameSite=Lax, Secure (on HTTPS), and short 30-min max-age.
 * ═══════════════════════════════════════════════════════════
 */

export const ACCESS_TOKEN_KEY = "smarthire-access-token";
export const REFRESH_TOKEN_KEY = "smarthire-refresh-token";
export const SESSION_COOKIE_NAME = "smarthire-session";
/** Short-lived client routing cookie (30 minutes), refreshed on /users/me revalidation. */
export const SESSION_COOKIE_MAX_AGE_SECONDS = 1800;

let inMemoryAccessToken: string | null = null;

function isClient() {
    return typeof window !== "undefined";
}

function isSecureContext(): boolean {
    if (typeof window === "undefined") return true;
    return window.location.protocol === "https:";
}

export function buildSessionCookieString(
    role: string,
    isNewUser: boolean,
    secure: boolean = isSecureContext(),
    maxAgeSeconds: number = SESSION_COOKIE_MAX_AGE_SECONDS
): string {
    const value = encodeURIComponent(JSON.stringify({ role, isNewUser }));
    const secureAttr = secure ? "; Secure" : "";
    return `${SESSION_COOKIE_NAME}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${secureAttr}`;
}

export function buildClearSessionCookieString(secure: boolean = isSecureContext()): string {
    const secureAttr = secure ? "; Secure" : "";
    return `${SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax${secureAttr}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

export function setSessionCookie(role: string, isNewUser: boolean) {
    if (typeof document === "undefined") return;
    document.cookie = buildSessionCookieString(role, isNewUser);
}

export function clearSessionCookie() {
    if (typeof document === "undefined") return;
    document.cookie = buildClearSessionCookieString();
}

export interface OAuthTokenPair {
    accessToken: string;
    refreshToken: string;
}

/** Extract access/refresh tokens from either wrapped ({ data: { ... } }) or flat payloads, supporting camelCase and snake_case. */
export function extractOAuthTokens(payload: unknown): OAuthTokenPair | null {
    if (!payload || typeof payload !== "object") return null;
    const outer = payload as Record<string, unknown>;
    const inner =
        outer.data && typeof outer.data === "object"
            ? (outer.data as Record<string, unknown>)
            : outer;

    const accessToken =
        typeof inner.accessToken === "string"
            ? inner.accessToken
            : typeof inner.access_token === "string"
                ? inner.access_token
                : "";
    const refreshToken =
        typeof inner.refreshToken === "string"
            ? inner.refreshToken
            : typeof inner.refresh_token === "string"
                ? inner.refresh_token
                : "";

    if (!accessToken || !refreshToken) return null;
    return { accessToken, refreshToken };
}

export const tokenStorage = {
    getAccessToken(): string | null {
        if (!isClient()) return null;
        if (inMemoryAccessToken) return inMemoryAccessToken;
        try {
            const sessionToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
            if (sessionToken) {
                inMemoryAccessToken = sessionToken;
                return sessionToken;
            }
            // One-time migration: move any legacy localStorage access token into sessionStorage and purge it
            const legacyToken = localStorage.getItem(ACCESS_TOKEN_KEY);
            if (legacyToken) {
                inMemoryAccessToken = legacyToken;
                sessionStorage.setItem(ACCESS_TOKEN_KEY, legacyToken);
                localStorage.removeItem(ACCESS_TOKEN_KEY);
                return legacyToken;
            }
            return null;
        } catch {
            return inMemoryAccessToken;
        }
    },

    getRefreshToken(): string | null {
        if (!isClient()) return null;
        try {
            return localStorage.getItem(REFRESH_TOKEN_KEY) ?? sessionStorage.getItem(REFRESH_TOKEN_KEY);
        } catch {
            return null;
        }
    },

    setAccessToken(token: string) {
        if (!isClient()) return;
        inMemoryAccessToken = token;
        try {
            sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
            localStorage.removeItem(ACCESS_TOKEN_KEY);
        } catch {
            // Storage unavailable (private browsing / quota exceeded)
        }
    },

    setTokens(accessToken: string, refreshToken: string) {
        if (!isClient()) return;
        inMemoryAccessToken = accessToken;
        try {
            sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
            localStorage.removeItem(ACCESS_TOKEN_KEY);
            localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
        } catch {
            // Storage unavailable (private browsing / quota exceeded)
        }
    },

    clearTokens() {
        inMemoryAccessToken = null;
        if (!isClient()) return;
        try {
            sessionStorage.removeItem(ACCESS_TOKEN_KEY);
            sessionStorage.removeItem(REFRESH_TOKEN_KEY);
            localStorage.removeItem(ACCESS_TOKEN_KEY);
            localStorage.removeItem(REFRESH_TOKEN_KEY);
        } catch {
            // Storage unavailable
        }
    },

    /** @deprecated use clearTokens() */
    clear() {
        this.clearTokens();
    },
};
