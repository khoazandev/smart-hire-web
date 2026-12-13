"use client";

import { RouteErrorFallback } from "@/shared/components/feedback/RouteErrorFallback";

export default function MainGroupError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return <RouteErrorFallback error={error} reset={reset} />;
}
