"use client";

import { RouteErrorFallback } from "@/shared/components/feedback/RouteErrorFallback";

export default function RootError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return <RouteErrorFallback error={error} reset={reset} />;
}
