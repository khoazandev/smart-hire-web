"use client";

/**
 * /auth/callback — GitHub OAuth callback handler
 *
 * Flow:
 *  1. Scrub sensitive query/hash params from URL immediately
 *  2. Exchange one-time `code` via POST /api/v1/auth/oauth/exchange (with temporary legacy token fallback)
 *  3. Store new JWT tokens via tokenStorage
 *  4. Fetch full user profile via /users/me for authoritative role & onboarding status
 *  5. Set short-lived session routing cookie and redirect safely
 */

import { authApi } from "@/features/auth/api/auth-api";
import {
    clearSessionCookie,
    extractOAuthTokens,
    setSessionCookie,
    tokenStorage,
} from "@/features/auth/lib/token-storage";
import { getSafeRedirectPath, withBasePath } from "@/shared/utils/sanitize";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

const VALID_ROLES = new Set(["candidate", "hr", "admin"]);

function Spinner() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] dark:bg-[#141A21]">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 rounded-full border-4 border-[#22c55e] border-t-transparent animate-spin" />
                <p className="text-[#637381] dark:text-[#919EAB] text-sm font-medium">
                    Đang xử lý đăng nhập GitHub...
                </p>
            </div>
        </div>
    );
}

function CallbackInner() {
    const params = useSearchParams();
    const hasRun = useRef(false);

    useEffect(() => {
        // Prevent double-execution in React Strict Mode
        if (hasRun.current) return;
        hasRun.current = true;

        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const code = params.get("code") ?? hashParams.get("code");
        const accessToken =
            params.get("accessToken") ??
            params.get("access_token") ??
            hashParams.get("accessToken") ??
            hashParams.get("access_token");
        const refreshToken =
            params.get("refreshToken") ??
            params.get("refresh_token") ??
            hashParams.get("refreshToken") ??
            hashParams.get("refresh_token");
        const error = params.get("error") ?? hashParams.get("error");
        const errorMessage = params.get("message") ?? "Đăng nhập GitHub thất bại.";
        const rawRedirect =
            params.get("next") ??
            params.get("callbackUrl") ??
            params.get("redirect") ??
            hashParams.get("next") ??
            hashParams.get("callbackUrl") ??
            hashParams.get("redirect");
        const safeRedirect = rawRedirect ? getSafeRedirectPath(rawRedirect, "") : "";

        // Scrub sensitive params from browser URL/history immediately
        window.history.replaceState({}, document.title, window.location.pathname);

        if (error || (!code && (!accessToken || !refreshToken))) {
            clearSessionCookie();
            tokenStorage.clearTokens();
            window.location.href = `${withBasePath("/login")}?error=${encodeURIComponent(errorMessage)}`;
            return;
        }

        // ── 1. Clear any stale session from previous login ────────────
        clearSessionCookie();
        tokenStorage.clearTokens();

        const resolveTokens = async () => {
            if (code) {
                const exchangeRes = await authApi.exchangeOAuthCode(code);
                const tokens = extractOAuthTokens(exchangeRes.data);
                if (!tokens) {
                    throw new Error("Invalid OAuth exchange response");
                }
                return tokens;
            }
            return {
                accessToken: accessToken!,
                refreshToken: refreshToken!,
            };
        };

        // ── 2. Exchange/store tokens & fetch authoritative profile ────
        resolveTokens()
            .then((tokens) => {
                tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken);
                return authApi.getMe();
            })
            .then((res) => {
                const meData = res.data?.data;
                if (!meData || typeof meData !== "object") {
                    throw new Error("Invalid user profile");
                }
                const rawRole = typeof meData.role === "string" ? meData.role.toLowerCase() : "candidate";
                const role = VALID_ROLES.has(rawRole) ? rawRole : "candidate";
                const isOnboarded = Boolean(meData.isOnboarded);

                // ── 3. Set fresh short-lived session cookie ───────────
                setSessionCookie(role, !isOnboarded);

                // ── 4. Redirect safely based on safeRedirect or role ──
                if (safeRedirect) {
                    window.location.href = withBasePath(safeRedirect);
                } else if (role === "admin") {
                    window.location.href = withBasePath("/admin/dashboard");
                } else if (role === "hr") {
                    window.location.href = withBasePath(isOnboarded ? "/employer/dashboard" : "/employer/onboarding");
                } else {
                    window.location.href = withBasePath(isOnboarded ? "/dashboard" : "/dashboard/onboarding");
                }
            })
            .catch(() => {
                // Fail closed: never trust unverified URL role/onboarding params
                tokenStorage.clearTokens();
                clearSessionCookie();
                const msg = "Không thể xác thực phiên đăng nhập GitHub. Vui lòng thử lại.";
                window.location.href = `${withBasePath("/login")}?error=${encodeURIComponent(msg)}`;
            });
    }, [params]);

    return <Spinner />;
}

export default function AuthCallbackPage() {
    return (
        <Suspense fallback={<Spinner />}>
            <CallbackInner />
        </Suspense>
    );
}
