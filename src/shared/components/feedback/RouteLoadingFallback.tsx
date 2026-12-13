import { Loader2 } from "lucide-react";

interface RouteLoadingFallbackProps {
    label?: string;
}

export function RouteLoadingFallback({ label = "Đang tải trang..." }: RouteLoadingFallbackProps) {
    return (
        <div
            role="status"
            aria-live="polite"
            className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-16 gap-3"
        >
            <Loader2 className="w-8 h-8 text-[#22C55E] animate-spin" aria-hidden="true" />
            <p className="text-sm font-medium text-[#637381] dark:text-[#919EAB]">{label}</p>
        </div>
    );
}
