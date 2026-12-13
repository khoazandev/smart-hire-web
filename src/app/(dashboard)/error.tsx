"use client";

import { RouteErrorFallback } from "@/shared/components/feedback/RouteErrorFallback";

export default function DashboardGroupError({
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
            title="Không thể tải trang làm việc"
            description="Đã xảy ra lỗi khi tải dữ liệu bảng điều khiển. Vui lòng thử lại."
            homeHref="/dashboard"
            homeLabel="Về Dashboard"
        />
    );
}
