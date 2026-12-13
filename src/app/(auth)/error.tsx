"use client";

import { RouteErrorFallback } from "@/shared/components/feedback/RouteErrorFallback";

export default function AuthGroupError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <RouteErrorFallback
            error={error}
            reset={reset}
            title="Lỗi xác thực"
            description="Không thể tải biểu mẫu đăng nhập/đăng ký. Vui lòng thử lại."
            homeHref="/login"
            homeLabel="Về trang đăng nhập"
        />
    );
}
