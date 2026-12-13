"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Eye,EyeOff,Fingerprint,Lock,Mail } from "lucide-react";
import Link from "next/link";
import { useRouter,useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
// GitHub SVG icon (inline — no extra dep needed)

import { Button } from "@/shared/components/ui/button";
import { getErrorMessage } from "@/shared/lib/api-error";
import { Input } from "@/shared/components/ui/input";
import { useToastHelpers } from "@/shared/components/ui/toast";
import { getSafeRedirectPath } from "@/shared/utils/sanitize";
import { useAuth } from "../hooks/use-auth";
import { clearSessionCookie, tokenStorage } from "../lib/token-storage";
import { loginSchema, type LoginSchema } from "../schemas/login-schema";

function generateOAuthState(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function LoginForm() {
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const toastHelpers = useToastHelpers();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { login } = useAuth();

    // Show GitHub error from redirect (e.g. ?error=...)
    const githubError = searchParams.get("error");

    const handleGitHubLogin = () => {
        const clientId = process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID;
        const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "";
        if (!clientId || !apiBase) {
            toastHelpers.error("Chưa cấu hình GitHub OAuth", "Vui lòng liên hệ quản trị viên.");
            return;
        }

        // ── Clear any stale session first ──────────────────────────
        tokenStorage.clearTokens();
        clearSessionCookie();

        // Strip /v1 suffix to get the base API URL for OAuth callback
        const oauthBase = apiBase.replace(/\/v1$/, "");
        const redirectUri = encodeURIComponent(`${oauthBase}/auth/github/callback`);
        const scope = encodeURIComponent("user:email");
        const state = generateOAuthState();
        try {
            sessionStorage.setItem("smarthire-github-oauth-state", state);
        } catch {
            // sessionStorage unavailable
        }
        window.location.href = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(clientId)}&redirect_uri=${redirectUri}&scope=${scope}&state=${encodeURIComponent(state)}`;
    };

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginSchema>({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (data: LoginSchema) => {
        setIsLoading(true);
        try {
            const sessionUser = await login(data.email, data.password);
            toastHelpers.success("Đăng nhập thành công!", "Chào mừng trở lại SmartHire.");

            const rawRedirect =
                searchParams.get("next") ??
                searchParams.get("callbackUrl") ??
                searchParams.get("redirect");
            const safeRedirect = rawRedirect ? getSafeRedirectPath(rawRedirect, "") : "";
            if (safeRedirect) {
                router.push(safeRedirect);
            } else if (sessionUser.role === "candidate" && sessionUser.isOnboarded === false) {
                // Candidate hasn't completed onboarding yet
                router.push("/dashboard/onboarding");
            } else {
                router.push("/dashboard");
            }
        } catch (error: unknown) {
            toastHelpers.error("Đăng nhập thất bại", getErrorMessage(error, "Vui lòng kiểm tra lại email hoặc mật khẩu."));
        } finally {
            setIsLoading(false);
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 12 },
        visible: { opacity: 1, y: 0 },
    };

    // Common input classes matching Design System
    const inputClasses = "h-12 bg-transparent border-[rgba(145,158,171,0.2)] dark:border-[rgba(145,158,171,0.12)] focus:border-[#22C55E] focus:ring-[#22C55E]/10 rounded-xl transition-all text-[#1C252E] dark:text-white placeholder:text-[#919EAB]";

    return (
        <motion.div
            initial="hidden"
            animate="visible"
            transition={{ staggerChildren: 0.08, duration: 0.4 }}
            className="space-y-6"
        >
            {/* Header */}
            <motion.div className="space-y-2 text-center mb-6" variants={itemVariants}>
                <div className="inline-flex items-center justify-center w-14 h-14 mb-3 rounded-2xl bg-gradient-to-br from-[#22c55e] to-[#10b981] shadow-lg shadow-green-500/25">
                    <Fingerprint className="w-7 h-7 text-white" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-[#1C252E] dark:text-white">
                    Đăng nhập hệ thống
                </h1>
                <p className="text-[#637381] dark:text-[#C4CDD5] text-sm">
                    Nhập email và mật khẩu của bạn để tiếp tục.
                </p>
            </motion.div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Email */}
                <motion.div variants={itemVariants}>
                    <Input
                        label="Email"
                        type="email"
                        placeholder="ten@congty.com"
                        error={errors.email?.message}
                        {...register("email")}
                        className={inputClasses}
                        startIcon={<Mail className="text-[#919EAB] w-4 h-4" />}
                    />
                </motion.div>

                {/* Password */}
                <motion.div variants={itemVariants}>
                    <div className="relative">
                        <Input
                            label="Mật khẩu"
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            error={errors.password?.message}
                            {...register("password")}
                            className={`${inputClasses} pr-10`}
                            startIcon={<Lock className="text-[#919EAB] w-4 h-4" />}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                            className="absolute right-3 top-[38px] text-[#919EAB] hover:text-[#637381] dark:hover:text-[#C4CDD5] transition-colors"
                        >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>
                    <div className="flex justify-end mt-1">
                        <Link href="/forgot-password" className="text-xs text-[#22c55e] hover:text-[#16a34a] font-medium transition-colors">
                            Quên mật khẩu?
                        </Link>
                    </div>
                </motion.div>

                {/* Submit */}
                <motion.div variants={itemVariants} className="pt-4">
                    <Button
                        type="submit"
                        className="w-full h-12 text-base font-semibold bg-[#1C252E] dark:bg-white text-white dark:text-[#1C252E] hover:bg-[#1C252E]/90 dark:hover:bg-white/90 shadow-none border-0 rounded-xl transition-all"
                        isLoading={isLoading}
                        variant="primary"
                    >
                        Đăng nhập
                    </Button>
                </motion.div>

                {/* Divider */}
                <motion.div className="relative w-full py-3" variants={itemVariants}>
                    <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-[rgba(145,158,171,0.2)] dark:border-white/[0.08]" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase font-medium">
                        <span className="bg-white/80 dark:bg-white/[0.04] px-3 text-[#919EAB]">
                            Hoặc
                        </span>
                    </div>
                </motion.div>

                {/* GitHub OAuth button */}
                <motion.div variants={itemVariants}>
                    <button
                        type="button"
                        onClick={handleGitHubLogin}
                        className="w-full h-12 flex items-center justify-center gap-3 rounded-xl border border-[rgba(145,158,171,0.2)] dark:border-white/[0.1] bg-white dark:bg-white/[0.04] hover:bg-[#24292e] hover:text-white dark:hover:bg-white/[0.08] text-[#1C252E] dark:text-white text-sm font-semibold transition-all duration-200 group"
                    >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 0C5.37 0 0 5.373 0 12c0 5.303 3.438 9.8 8.205 11.387.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.084 1.84 1.237 1.84 1.237 1.07 1.834 2.809 1.304 3.495.997.108-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.929.43.372.823 1.102.823 2.222 0 1.606-.015 2.896-.015 3.286 0 .322.216.694.825.576C20.565 21.795 24 17.298 24 12c0-6.627-5.373-12-12-12z"/>
                        </svg>
                        <span>Tiếp tục với GitHub</span>
                    </button>
                    {githubError && (
                        <p className="mt-2 text-xs text-red-500 text-center">{githubError}</p>
                    )}
                </motion.div>


                <motion.div variants={itemVariants}>
                    <p className="text-center text-sm text-[#637381] dark:text-[#C4CDD5]">
                        Chưa có tài khoản?{" "}
                        <Link
                            href="/register"
                            className="font-semibold text-[#22C55E] hover:text-[#16A34A] transition-colors"
                        >
                            Đăng ký ngay
                        </Link>
                    </p>
                </motion.div>
            </form>
        </motion.div>
    );
}
