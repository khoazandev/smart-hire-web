"use client";

import {
dashboardApi,
type HrDashboardOverview,
} from "@/features/employer/api/dashboard-api";
import { getErrorMessage } from "@/shared/lib/api-error";
import { useCallback,useEffect,useRef,useState } from "react";

interface UseDashboardOverviewReturn {
    data: HrDashboardOverview | null;
    isLoading: boolean;
    error: string | null;
    refetch: () => void;
}

/**
 * Hook to fetch HR dashboard overview data.
 * Provides loading / error / data states + a manual refetch.
 */
export function useDashboardOverview(): UseDashboardOverviewReturn {
    const [data, setData] = useState<HrDashboardOverview | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const reqIdRef = useRef(0);

    const load = useCallback(async () => {
        const reqId = ++reqIdRef.current;
        setIsLoading(true);
        setError(null);
        try {
            const result = await dashboardApi.getOverview();
            if (reqId === reqIdRef.current) {
                setData(result);
            }
        } catch (err: unknown) {
            if (reqId === reqIdRef.current) {
                setError(getErrorMessage(err, "Không thể tải dữ liệu dashboard"));
            }
        } finally {
            if (reqId === reqIdRef.current) {
                setIsLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        load();
        return () => {
            reqIdRef.current += 1;
        };
    }, [load]);

    return { data, isLoading, error, refetch: load };
}
