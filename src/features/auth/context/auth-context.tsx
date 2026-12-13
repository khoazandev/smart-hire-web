"use client";

/**
 * ═══════════════════════════════════════════════════════════
 *  AuthContext — Real API Authentication
 *
 *  • login(email, password)  → POST /auth/login
 *  • register(payload)       → POST /auth/register (auto-login)
 *  • logout()                → clears tokens + session
 *  • updateProfile(data)     → PUT /auth/me
 *  • changePassword(data)    → PUT /auth/me/password
 *  • Session restore on mount → validates stored token via /auth/me
 *  • Tokens stored in localStorage, attached by apiClient interceptor
 *
 *  Backend wraps every response in { code, success, message, data }.
 *  Axios res.data  = wrapper
 *  Axios res.data.data = actual payload
 * ═══════════════════════════════════════════════════════════
 */

import { getErrorMessage } from "@/shared/lib/api-error";
import React,{
createContext,
useCallback,
useEffect,
useMemo,
useRef,
useState,
} from "react";
import { authApi } from "../api/auth-api";
import {
clearSessionCookie,
SESSION_COOKIE_NAME,
setSessionCookie as writeSessionCookie,
tokenStorage,
} from "../lib/token-storage";
import type {
AuthLoginData,
AuthStatus,
ChangePasswordPayload,
RegisterPayload,
SessionUser,
UpdateProfilePayload,
UserData,
} from "../types/auth-types";

// ─── Helpers ─────────────────────────────────────────────

const VALID_ROLES = new Set<SessionUser["role"]>(["candidate", "hr", "admin"]);

function normalizeRole(raw: unknown): SessionUser["role"] {
    if (typeof raw === "string") {
        const lower = raw.toLowerCase() as SessionUser["role"];
        if (VALID_ROLES.has(lower)) return lower;
    }
    return "candidate";
}

/** Map the flat backend login/register payload to SessionUser */
function toSessionUser(d: AuthLoginData): SessionUser {
    return {
        id: String(d.userId),
        fullName: d.fullName,
        email: d.email,
        role: normalizeRole(d.role),
        joinedDate: new Date().toISOString(),
        isNewUser: !(d.isOnboarded ?? false),
        isOnboarded: d.isOnboarded ?? false, // Mapped from backend payload
    };
}

/** Map the richer UserData (from GET /auth/me) to SessionUser */
function userDataToSession(d: UserData): SessionUser {
    return {
        id: String(d.id),
        fullName: d.fullName,
        email: d.email,
        role: normalizeRole(d.role),
        avatarUrl: d.avatarUrl ?? undefined,
        phone: d.phone ?? undefined,
        joinedDate: d.createdAt,
        isNewUser: !(d.isOnboarded ?? false),
        isOnboarded: d.isOnboarded ?? false,
    };
}

/** Set a short-lived routing cookie the Next.js proxy can read to gate routes */
function setSessionCookie(user: SessionUser) {
    writeSessionCookie(user.role, user.isNewUser ?? false);
}

// ─── Context Value ───────────────────────────────────────
export interface AuthContextValue {
    user: SessionUser | null;
    status: AuthStatus;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<SessionUser>;
    register: (data: RegisterPayload) => Promise<void>;
    logout: () => void;
    completeOnboarding: () => void;
    updateProfile: (data: UpdateProfilePayload) => Promise<void>;
    changePassword: (data: ChangePasswordPayload) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<SessionUser | null>(null);
    const [status, setStatus] = useState<AuthStatus>("loading");
    const authGenerationRef = useRef(0);

    // ── Session restore on mount ─────────────────────────
    useEffect(() => {
        const hasToken = Boolean(tokenStorage.getAccessToken() || tokenStorage.getRefreshToken());
        if (!hasToken) {
            clearSessionCookie();
            setStatus("unauthenticated");
            return;
        }

        let cancelled = false;
        const generation = authGenerationRef.current;

        // Try to validate the stored token via /users/me
        authApi
            .getMe()
            .then((res) => {
                if (cancelled || generation !== authGenerationRef.current) return;
                const meData = res.data?.data;

                // Try the rich UserData shape first, fall back to slim { email }
                if (meData && typeof meData === "object" && "id" in meData && "fullName" in meData) {
                    const sessionUser = userDataToSession(meData as unknown as UserData);
                    setUser(sessionUser);
                    setSessionCookie(sessionUser);
                    setStatus("authenticated");
                } else if (meData && typeof meData === "object" && "email" in meData) {
                    // Legacy slim response — best-effort
                    const slim = meData as unknown as { email: string };
                    const sessionUser: SessionUser = {
                        id: "",
                        fullName: slim.email.split("@")[0],
                        email: slim.email,
                        role: "candidate",
                        joinedDate: new Date().toISOString(),
                    };
                    setUser(sessionUser);
                    setSessionCookie(sessionUser);
                    setStatus("authenticated");
                } else {
                    throw new Error("Invalid user profile response");
                }
            })
            .catch(() => {
                if (cancelled || generation !== authGenerationRef.current) return;
                // Token expired or invalid — clear and mark unauthenticated
                tokenStorage.clearTokens();
                clearSessionCookie();
                setStatus("unauthenticated");
            });

        return () => {
            cancelled = true;
        };
    }, []);

    // ── Login ────────────────────────────────────────────
    const login = useCallback(async (email: string, password: string): Promise<SessionUser> => {
        const generation = ++authGenerationRef.current;
        setStatus("loading");
        try {
            const res = await authApi.login(email, password);
            if (generation !== authGenerationRef.current) {
                throw new Error("Phiên đăng nhập đã bị hủy.");
            }
            const payload = res.data?.data; // AuthLoginData
            if (!payload?.accessToken || !payload?.refreshToken) {
                throw new Error("Phản hồi đăng nhập không hợp lệ.");
            }

            tokenStorage.setTokens(payload.accessToken, payload.refreshToken);

            // Immediately fetch full profile to get isOnboarded status
            let sessionUser: SessionUser;
            try {
                const meRes = await authApi.getMe();
                const meData = meRes.data?.data;
                if (meData && typeof meData === "object" && "id" in meData && "fullName" in meData) {
                    sessionUser = userDataToSession(meData as unknown as UserData);
                } else {
                    sessionUser = toSessionUser(payload);
                }
            } catch {
                // Fallback if /users/me fails
                sessionUser = toSessionUser(payload);
            }

            if (generation !== authGenerationRef.current) {
                throw new Error("Phiên đăng nhập đã bị hủy.");
            }

            setUser(sessionUser);
            setSessionCookie(sessionUser);
            setStatus("authenticated");
            return sessionUser;
        } catch (err) {
            if (generation === authGenerationRef.current) {
                setUser(null);
                setStatus("unauthenticated");
            }
            throw new Error(getErrorMessage(err, "Đã xảy ra lỗi không xác định khi đăng nhập."));
        }
    }, []);

    // ── Register ─────────────────────────────────────────
    const register = useCallback(async (data: RegisterPayload) => {
        const generation = ++authGenerationRef.current;
        setStatus("loading");
        try {
            const res = await authApi.register(data);
            if (generation !== authGenerationRef.current) return;
            const payload = res.data?.data; // AuthLoginData
            if (!payload || typeof payload !== "object") {
                throw new Error("Phản hồi đăng ký không hợp lệ.");
            }

            if (payload.accessToken && payload.refreshToken) {
                tokenStorage.setTokens(payload.accessToken, payload.refreshToken);
                const sessionUser = toSessionUser(payload);
                setUser(sessionUser);
                setSessionCookie(sessionUser);
                setStatus("authenticated");
            } else {
                setUser(null);
                setStatus("unauthenticated");
            }
        } catch (err) {
            if (generation === authGenerationRef.current) {
                setUser(null);
                setStatus("unauthenticated");
            }
            throw new Error(getErrorMessage(err, "Đã xảy ra lỗi không xác định khi đăng ký."));
        }
    }, []);

    // ── Logout ───────────────────────────────────────────
    const logout = useCallback(() => {
        authGenerationRef.current += 1;
        tokenStorage.clearTokens();
        clearSessionCookie();
        if (typeof window !== "undefined") {
            try {
                localStorage.removeItem(SESSION_COOKIE_NAME);
            } catch {
                // ignore storage errors
            }
        }
        setUser(null);
        setStatus("unauthenticated");
    }, []);

    // ── Complete Onboarding ──────────────────────────────
    const completeOnboarding = useCallback(() => {
        setUser((prev) => {
            if (!prev) return null;
            const updated = { ...prev, isNewUser: false, isOnboarded: true };
            setSessionCookie(updated);
            return updated;
        });
    }, []);

    // ── Update Profile ───────────────────────────────────
    const updateProfile = useCallback(async (data: UpdateProfilePayload) => {
        try {
            const res = await authApi.updateMe(data);
            const updated = res.data.data;
            setUser(userDataToSession(updated));
        } catch (err) {
            throw new Error(getErrorMessage(err, "Không thể cập nhật hồ sơ."));
        }
    }, []);

    // ── Change Password ──────────────────────────────────
    const changePassword = useCallback(async (data: ChangePasswordPayload) => {
        try {
            await authApi.changePassword(data);
        } catch (err) {
            throw new Error(getErrorMessage(err, "Không thể đổi mật khẩu."));
        }
    }, []);

    // ── Memoised context value ───────────────────────────
    const value = useMemo<AuthContextValue>(
        () => ({
            user,
            status,
            isAuthenticated: status === "authenticated",
            isLoading: status === "loading",
            login,
            register,
            logout,
            completeOnboarding,
            updateProfile,
            changePassword,
        }),
        [user, status, login, register, logout, completeOnboarding, updateProfile, changePassword]
    );

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
}
