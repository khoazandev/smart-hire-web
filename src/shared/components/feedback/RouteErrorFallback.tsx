"use client";

import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

interface RouteErrorFallbackProps {
    error: Error & { digest?: string };
    reset: () => void;
    title?: string;
    description?: string;
    homeHref?: string;
    homeLabel?: string;
}

export function RouteErrorFallback({
    error,
    reset,
    title = "Đã xảy ra lỗi không mong muốn",
    description = "Hệ thống gặp sự cố khi hiển thị trang này. Vui lòng thử lại hoặc quay về trang chính.",
    homeHref = "/",
    homeLabel = "Về trang chủ",
}: RouteErrorFallbackProps) {
    useEffect(() => {
        console.error("[RouteError]", error);
    }, [error]);

    return (
        <div
            role="alert"
            className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-16 text-center"
        >
            <div className="w-16 h-16 rounded-2xl bg-rose-500/10 dark:bg-rose-500/20 flex items-center justify-center mb-6">
                <AlertTriangle className="w-8 h-8 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-[#1C252E] dark:text-white mb-2">
                {title}
            </h1>
            <p className="text-sm sm:text-base text-[#637381] dark:text-[#919EAB] max-w-md mb-8">
                {description}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                    type="button"
                    onClick={reset}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    Thử lại
                </button>
                <Link
                    href={homeHref}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[rgba(145,158,171,0.32)] dark:border-white/20 text-[#1C252E] dark:text-white text-sm font-semibold hover:bg-[rgba(145,158,171,0.08)] transition-colors"
                >
                    <Home className="w-4 h-4" aria-hidden="true" />
                    {homeLabel}
                </Link>
            </div>
        </div>
    );
}
