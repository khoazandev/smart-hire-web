"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence,motion } from "framer-motion";
import { ArrowLeft,CheckCircle2,Lock,RefreshCw,ShieldCheck,XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect,useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useToastHelpers } from "@/shared/components/ui/toast";
import { isApiError } from "@/shared/lib/api-error";
import { authApi } from "../api/auth-api";
import { resetPasswordSchema,type ResetPasswordSchema } from "../schemas/reset-password-schema";

interface ResetPasswordFormProps {
    token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
    // UI Verification States
    const [isVerifying, setIsVerifying] = useState(true);
    const [isValidToken, setIsValidToken] = useState(false);
    const [verifyError, setVerifyError] = useState<string | null>(null);

    // Form submission states
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    
    const router = useRouter();
    const toastHelpers = useToastHelpers();

    useEffect(() => {
        // Scrub reset token from URL/history immediately
        if (typeof window !== "undefined" && window.location.search) {
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }, []);

    useEffect(() => {
        if (!isSuccess) return;
        const timer = setTimeout(() => {
            router.push("/login");
        }, 3000);
        return () => clearTimeout(timer);
    }, [isSuccess, router]);

    useEffect(() => {
        let cancelled = false;
        // Pre-validate token on mount
        const verifyToken = async () => {
            try {
                await authApi.verifyResetToken(token);
                if (!cancelled) setIsValidToken(true);
            } catch (error) {
                if (!cancelled) {
                    // Backend AuthController currently validates the reset token on POST /auth/reset-password
                    // and does not expose GET /auth/verify-reset-token (returns 404). Allow the form to submit
                    // in that case rather than blocking password reset with a false "invalid link" error.
                    if (isApiError(error) && error.status === 404) {
                        setIsValidToken(true);
                    } else {
                        const message = isApiError(error)
                            ? error.message
                            : "Đã có lỗi xảy ra khi kiểm tra liên kết của bạn.";
                        setVerifyError(message);
                        setIsValidToken(false);
                    }
                }
            } finally {
                if (!cancelled) setIsVerifying(false);
            }
        };

        if (token) {
            verifyToken();
        } else {
            setVerifyError("Thiếu mã xác thực trong đường dẫn.");
            setIsVerifying(false);
        }

        return () => {
            cancelled = true;
        };
    }, [token]);

    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<ResetPasswordSchema>({
        resolver: zodResolver(resetPasswordSchema),
    });

    const [passwordValue, confirmPasswordValue] = useWatch({
        control,
        name: ["password", "confirmPassword"],
    });

    const onSubmit = async (data: ResetPasswordSchema) => {
        setIsLoading(true);
        try {
            await authApi.resetPassword(token, data.password);
            setIsSuccess(true);
        } catch (error) {
            const message = isApiError(error)
                ? error.message
                : "Đã có lỗi xảy ra. Vui lòng thử lại sau.";
            toastHelpers.error("Không thể đặt lại mật khẩu", message);
        } finally {
            setIsLoading(false);
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 10 },
        visible: { opacity: 1, y: 0 },
    };

    const inputClasses = "h-12 bg-transparent border-[rgba(145,158,171,0.2)] dark:border-[rgba(145,158,171,0.12)] focus:border-[#22C55E] focus:ring-[#22C55E]/10 rounded-xl transition-all text-[#1C252E] dark:text-white placeholder:text-[#919EAB]";

    return (
        <motion.div
            initial="hidden"
            animate="visible"
            transition={{ staggerChildren: 0.1, duration: 0.4 }}
            className="w-full"
        >
            <AnimatePresence mode="wait">
                {isVerifying ? (
                    /* ─── Loading State ─── */
                    <motion.div
                        key="verifying"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                        className="flex flex-col items-center justify-center py-12 text-center space-y-6"
                    >
                        <RefreshCw className="h-10 w-10 text-[#22C55E] animate-spin" />
                        <div className="space-y-2">
                            <h3 className="text-xl font-bold text-[#1C252E] dark:text-white">
                                Đang kiểm tra liên kết
                            </h3>
                            <p className="text-[#637381] dark:text-[#C4CDD5] text-sm">
                                Vui lòng đợi trong giây lát...
                            </p>
                        </div>
                    </motion.div>
                ) : !isValidToken ? (
                    /* ─── Error State ─── */
                    <motion.div
                        key="invalid"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                        className="flex flex-col items-center justify-center py-8 text-center space-y-6"
                    >
                        <div className="relative w-20 h-20 flex items-center justify-center mb-2">
                            <div className="absolute inset-0 bg-red-500/15 blur-xl rounded-full" />
                            <XCircle className="h-14 w-14 text-red-500 relative z-10" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-xl font-bold text-[#1C252E] dark:text-white">
                                Liên kết không hợp lệ
                            </h3>
                            <p className="text-[#637381] dark:text-[#C4CDD5] text-sm max-w-sm mx-auto">
                                {verifyError || "Liên kết đặt lại mật khẩu này đã hết hạn hoặc không tồn tại."}
                            </p>
                        </div>
                        <div className="w-full pt-4">
                            <Link
                                href="/forgot-password"
                                className="inline-flex items-center justify-center w-full h-12 rounded-xl text-base font-medium border border-[rgba(145,158,171,0.2)] text-[#1C252E] dark:text-white hover:bg-[#F4F6F8] dark:hover:bg-[rgba(145,158,171,0.08)] transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" />
                                Yêu cầu liên kết mới
                            </Link>
                        </div>
                    </motion.div>
                ) : !isSuccess ? (
                    <motion.div
                        key="form"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-6"
                    >
                        {/* Header */}
                        <motion.div className="space-y-2 text-center mb-6" variants={itemVariants}>
                            <div className="inline-flex items-center justify-center w-14 h-14 mb-3 rounded-2xl bg-gradient-to-br from-[#22c55e] to-[#10b981] shadow-lg shadow-green-500/25">
                                <ShieldCheck className="w-7 h-7 text-white" />
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight text-[#1C252E] dark:text-white">
                                Đặt lại mật khẩu
                            </h1>
                            <p className="text-[#637381] dark:text-[#C4CDD5] text-sm max-w-xs mx-auto">
                                Tạo mật khẩu mới cho tài khoản của bạn. Hãy đảm bảo mật khẩu đủ mạnh và an toàn.
                            </p>
                        </motion.div>

                        {/* Form */}
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                            <motion.div variants={itemVariants}>
                                <Input
                                    label="Mật khẩu mới"
                                    type="password"
                                    placeholder="••••••••"
                                    error={errors.password?.message}
                                    {...register("password")}
                                    className={inputClasses}
                                    startIcon={<Lock className="text-[#919EAB] w-4 h-4" />}
                                />
                            </motion.div>

                            <motion.div variants={itemVariants}>
                                <Input
                                    label="Xác nhận mật khẩu"
                                    type="password"
                                    placeholder="••••••••"
                                    error={errors.confirmPassword?.message}
                                    {...register("confirmPassword")}
                                    className={inputClasses}
                                    startIcon={<Lock className="text-[#919EAB] w-4 h-4" />}
                                    endIcon={
                                        Boolean(confirmPasswordValue) &&
                                        passwordValue === confirmPasswordValue &&
                                        !errors.confirmPassword &&
                                        !errors.password && (
                                            <CheckCircle2 className="text-[#22C55E] h-4 w-4" />
                                        )
                                    }
                                />
                            </motion.div>

                            <motion.div variants={itemVariants} className="pt-2">
                                <Button
                                    type="submit"
                                    className="w-full h-12 text-base font-semibold bg-[#1C252E] dark:bg-white text-white dark:text-[#1C252E] hover:bg-[#1C252E]/90 dark:hover:bg-white/90 shadow-none border-0 rounded-xl transition-all"
                                    isLoading={isLoading}
                                    variant="primary"
                                >
                                    <span className="mr-2">Cập nhật mật khẩu</span>
                                    <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                                </Button>
                            </motion.div>
                        </form>
                    </motion.div>
                ) : (
                    /* ─── Success State ─── */
                    <motion.div
                        key="success"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, type: "spring" }}
                        className="flex flex-col items-center justify-center py-8 text-center space-y-6"
                    >
                        <div className="relative w-20 h-20 flex items-center justify-center">
                            <div className="absolute inset-0 bg-[#22C55E]/15 blur-xl rounded-full animate-pulse" />
                            <CheckCircle2 className="h-14 w-14 text-[#22C55E] relative z-10" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-xl font-bold text-[#1C252E] dark:text-white">
                                Cập nhật thành công
                            </h3>
                            <p className="text-[#637381] dark:text-[#C4CDD5] text-sm max-w-xs mx-auto">
                                Mật khẩu của bạn đã được cập nhật. Đang chuyển hướng đến trang đăng nhập...
                            </p>
                        </div>
                        {/* Progress bar */}
                        <div className="w-full h-1 bg-[rgba(145,158,171,0.08)] dark:bg-white/[0.06] rounded-full overflow-hidden mt-4">
                            <motion.div
                                className="h-full bg-gradient-to-r from-[#22c55e] to-[#10b981] rounded-full"
                                initial={{ width: "0%" }}
                                animate={{ width: "100%" }}
                                transition={{ duration: 3, ease: "linear" }}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}
