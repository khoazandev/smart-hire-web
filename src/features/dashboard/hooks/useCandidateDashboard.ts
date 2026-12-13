/**
 * ═══════════════════════════════════════════════════════════
 *  useCandidateDashboard — Fetches real dashboard data
 *
 *  Returns { data, isLoading, error } for the dashboard page.
 *  Falls back gracefully if API fails.
 * ═══════════════════════════════════════════════════════════
 */

"use client";

import { getErrorMessage } from "@/shared/lib/api-error";
import { useCallback,useEffect,useRef,useState } from "react";
import {
candidateDashboardApi,
type CandidateDashboardOverview,
} from "../api/candidate-dashboard-api";

interface UseCandidateDashboardReturn {
    data: CandidateDashboardOverview | null;
    isLoading: boolean;
    error: string | null;
    refetch: () => void;
}

export function useCandidateDashboard(): UseCandidateDashboardReturn {
    const [data, setData] = useState<CandidateDashboardOverview | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const reqIdRef = useRef(0);

    const fetchData = useCallback(async () => {
        const reqId = ++reqIdRef.current;
        setIsLoading(true);
        setError(null);
        try {
            const result = await candidateDashboardApi.getOverview();
            if (reqId === reqIdRef.current) {
                setData(result);
            }
        } catch (err: unknown) {
            if (reqId === reqIdRef.current) {
                setError(getErrorMessage(err, "Không thể tải dữ liệu dashboard."));
            }
            console.error("[useCandidateDashboard] Error:", err);
        } finally {
            if (reqId === reqIdRef.current) {
                setIsLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        fetchData();
        return () => {
            reqIdRef.current += 1;
        };
    }, [fetchData]);

    return { data, isLoading, error, refetch: fetchData };
}
