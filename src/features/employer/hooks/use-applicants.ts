/**
 * ═══════════════════════════════════════════════════════════
 *  useApplicants — Data-fetching hook for employer applicants
 *
 *  • Calls the real API via employerApplicantApi
 *  • Falls back to mock data while backend is unavailable
 *  • Provides loading / error / data states
 * ═══════════════════════════════════════════════════════════
 */

"use client";

import { getErrorMessage } from "@/shared/lib/api-error";
import { useCallback,useEffect,useState } from "react";
import { employerApplicantApi } from "../api/employer-api";
import type { EmployerApplicant } from "../types/mock-applicants";

// ─── Params ──────────────────────────────────────────────

interface UseApplicantsParams {
  search: string;
  sortBy: "score-desc" | "score-asc" | "date-desc";
}

// ─── Return Type ─────────────────────────────────────────

interface UseApplicantsReturn {
  applicants: EmployerApplicant[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

// ─── Client-side fallback sort/filter ────────────────────

function applyClientFilters(
  data: readonly EmployerApplicant[],
  search: string,
  sortBy: string
): EmployerApplicant[] {
  let result = [...data];

  // Filter
  if (search) {
    const lowerQuery = search.toLowerCase();
    result = result.filter(
      (app) =>
        (app.fullName || "").toLowerCase().includes(lowerQuery) ||
        app.skills.some((skill) => skill.toLowerCase().includes(lowerQuery))
    );
  }

  // Sort
  result.sort((a, b) => {
    if (sortBy === "score-desc")
      return (b.aiAnalysis?.matchScore ?? -1) - (a.aiAnalysis?.matchScore ?? -1);
    if (sortBy === "score-asc")
      return (a.aiAnalysis?.matchScore ?? -1) - (b.aiAnalysis?.matchScore ?? -1);
    if (sortBy === "date-desc")
      return (
        new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()
      );
    return 0;
  });

  return result;
}

// ─── Hook ────────────────────────────────────────────────

export function useApplicants(
  jobId: string,
  params: UseApplicantsParams
): UseApplicantsReturn {
  const [data, setData] = useState<EmployerApplicant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchTrigger, setFetchTrigger] = useState(0);

  const refetch = useCallback(() => {
    setFetchTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchApplicants() {
      setIsLoading(true);
      setError(null);

      try {
        let resultData: EmployerApplicant[] = [];
        if (jobId === "ALL") {
          const response = await employerApplicantApi.getAll();
          resultData = response.data.data || [];
          resultData = applyClientFilters(resultData, params.search, params.sortBy);
        } else {
          const response = await employerApplicantApi.list({
            jobId,
            search: params.search || undefined,
            sortBy: params.sortBy,
          });
          resultData = response.data.data?.data || [];
        }

        if (!cancelled) {
          setData(resultData);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load applicants"));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchApplicants();

    return () => {
      cancelled = true;
    };
  }, [jobId, params.search, params.sortBy, fetchTrigger]);

  return { applicants: data, isLoading, error, refetch };
}
