"use client";

import { authApi } from "@/features/auth/api/auth-api";
import {
    clearSessionCookie,
    extractOAuthTokens,
    setSessionCookie,
    tokenStorage,
} from "@/features/auth/lib/token-storage";
import { useToastHelpers } from "@/shared/components/ui/toast";
import { getSafeRedirectPath, withBasePath } from "@/shared/utils/sanitize";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

const VALID_ROLES = new Set(["candidate", "hr", "admin"]);

function OAuthSpinner() {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-[#161c24]">
            <div className="p-8 text-center bg-white dark:bg-[#212b36] shadow-xl rounded-2xl flex flex-col items-center">
                <svg className="w-12 h-12 text-[#22c55e] mb-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <h2 className="text-xl font-bold dark:text-white mb-2">Đang xác thực GitHub...</h2>
                <p className="text-gray-500 dark:text-gray-400">Đang chuyển hướng vào hệ thống...</p>
            </div>
        </div>
    );
}

function GitHubOAuthCallbackInner() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const toast = useToastHelpers();
    const hasCalledAuth = useRef(false);

    useEffect(() => {
        if (hasCalledAuth.current) return;
        hasCalledAuth.current = true;

        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const code = searchParams.get("code") ?? hashParams.get("code");
        const legacyAccessToken =
            hashParams.get("access_token") ??
            searchParams.get("access_token") ??
            hashParams.get("accessToken") ??
            searchParams.get("accessToken");
        const legacyRefreshToken =
            hashParams.get("refresh_token") ??
            searchParams.get("refresh_token") ??
            hashParams.get("refreshToken") ??
            searchParams.get("refreshToken");
        const returnedState = hashParams.get("state") ?? searchParams.get("state");
        const rawRedirect =
            searchParams.get("next") ??
            searchParams.get("callbackUrl") ??
            searchParams.get("redirect") ??
            hashParams.get("next") ??
            hashParams.get("callbackUrl") ??
            hashParams.get("redirect");
        const safeRedirect = rawRedirect ? getSafeRedirectPath(rawRedirect, "") : "";

        // Immediately scrub code/tokens/state from browser URL and history
        window.history.replaceState({}, document.title, window.location.pathname);

        let expectedState: string | null = null;
        try {
            expectedState = sessionStorage.getItem("smarthire-github-oauth-state");
            sessionStorage.removeItem("smarthire-github-oauth-state");
        } catch {
            // sessionStorage unavailable
        }

        const failAuth = (title: string, message: string) => {
            clearSessionCookie();
            tokenStorage.clearTokens();
            toast.error(title, message);
            router.replace("/login");
        };

        // If state is returned, it must match our stored CSRF state.
        // For legacy URL token callbacks, also reject mismatched state when expectedState exists.
        if (returnedState !== null && (!expectedState || returnedState !== expectedState)) {
            failAuth("Lỗi đăng nhập", "Phiên đăng nhập GitHub không hợp lệ.");
            return;
        }
        if (!code && expectedState && returnedState !== expectedState) {
            failAuth("Lỗi đăng nhập", "Phiên đăng nhập GitHub không hợp lệ.");
            return;
        }

        const resolveTokens = async () => {
            if (code) {
                const exchangeRes = await authApi.exchangeOAuthCode(code);
                const tokens = extractOAuthTokens(exchangeRes.data);
                if (!tokens) {
                    throw new Error("Invalid OAuth exchange response");
                }
                return tokens;
            }
            if (legacyAccessToken && legacyRefreshToken) {
                return {
                    accessToken: legacyAccessToken,
                    refreshToken: legacyRefreshToken,
                };
            }
            throw new Error("Missing OAuth code or token");
        };

        clearSessionCookie();
        tokenStorage.clearTokens();

        resolveTokens()
            .then(({ accessToken, refreshToken }) => {
                tokenStorage.setTokens(accessToken, refreshToken);
                return authApi.getMe();
            })
            .then((res) => {
                const meData = res.data?.data;
                if (!meData || typeof meData !== "object") {
                    throw new Error("Invalid user profile");
                }
                const rawRole = typeof meData.role === "string" ? meData.role.toLowerCase() : "candidate";
                const normalizedRole = VALID_ROLES.has(rawRole) ? rawRole : "candidate";
                const isOnboarded = Boolean(meData.isOnboarded);

                setSessionCookie(normalizedRole, !isOnboarded);
                toast.success("Đăng nhập GitHub thành công!");

                if (safeRedirect) {
                    window.location.href = withBasePath(safeRedirect);
                } else if (normalizedRole === "admin") {
                    window.location.href = withBasePath("/admin/dashboard");
                } else if (normalizedRole === "hr") {
                    window.location.href = withBasePath(isOnboarded ? "/employer/dashboard" : "/employer/onboarding");
                } else {
                    window.location.href = withBasePath(isOnboarded ? "/dashboard" : "/dashboard/onboarding");
                }
            })
            .catch(() => {
                failAuth("Đăng nhập thất bại", "Không thể xác thực phiên đăng nhập GitHub.");
            });
    }, [searchParams, router, toast]);

    return <OAuthSpinner />;
}

export default function GitHubOAuthCallbackSuccess() {
    return (
        <Suspense fallback={<OAuthSpinner />}>
            <GitHubOAuthCallbackInner />
        </Suspense>
    );
}
