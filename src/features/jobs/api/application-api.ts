/**
 * ═══════════════════════════════════════════════════════════
 *  Application API — Endpoint wrappers for job applications
 *
 *  POST   /applications/apply  → apply
 *  GET    /applications        → list (paginated, for tracking page)
 *  GET    /applications/me     → list my applications (flat)
 *  GET    /applications/{id}   → get detail with stage history
 *  DELETE /applications/{id}   → withdraw (hard delete)
 * ═══════════════════════════════════════════════════════════
 */

import { apiClient } from "@/shared/lib/api-client";
import { extractListPayload, unwrapApiPayload } from "@/shared/lib/api-unwrap";
import type { ApiWrapper, PageResponse } from "@/shared/types/api";

// ─── BE DTO mirrors ──────────────────────────────────────

/** Mirrors ApplicationTrackingResponse.java */
export interface ApplicationTrackingResponse {
  id: number;
  jobId: number;
  jobTitle: string;
  companyName: string;
  /** e.g. "APPLIED" | "INTERVIEW" | "HIRED" | "REJECTED" */
  currentStage: string;
  appliedAt: string; // ISO-8601 from LocalDateTime
  updatedAt: string;
  cvFileName: string | null;
  cvFileUrl: string | null;
}

/** Mirrors ApplicationHistoryResponse.java */
export interface ApplicationHistoryResponse {
  id: number;
  fromStage: string | null;
  toStage: string;
  note: string | null;
  createdAt: string;
  changedByName: string | null;
}

/** Mirrors ApplicationDetailResponse.java */
export interface ApplicationDetailResponse {
  id: number;
  jobId: number;
  jobTitle: string;
  companyName: string;
  currentStage: string;
  appliedAt: string;
  updatedAt: string;
  history: ApplicationHistoryResponse[];
}

// ─── Request Types ────────────────────────────────────────
export interface ApplyPayload {
  jobId: number;
  cvFileId: number;
}

// ─── Response Types ───────────────────────────────────────
/** Matches BE ApplicationResponse (returned by POST /apply) */
export interface ApplyResponse {
  id: number;
  jobId: number;
  candidateProfileId: number;
  cvFileId: number;
  stage: string;
  appliedAt: string;
}

/** Matches BE ApplicationTrackingResponse (returned by GET /me) */
export interface ApplicationTrackingDto {
  id: number;
  jobId: number;
  jobTitle: string;
  companyName: string;
  currentStage: string;
  appliedAt: string;
  updatedAt: string;
}

export { unwrapApiPayload };

export function extractApplicationList(
  raw:
    | ApplicationTrackingResponse[]
    | ApiWrapper<ApplicationTrackingResponse[]>
    | PageResponse<ApplicationTrackingResponse>
    | ApiWrapper<PageResponse<ApplicationTrackingResponse>>
    | null
    | undefined
): ApplicationTrackingResponse[] {
  return extractListPayload<ApplicationTrackingResponse>(raw);
}

// ─── API Methods ─────────────────────────────────────────
export const applicationApi = {
  /**
   * Submit a new application for a job.
   * Matches BE: POST /api/v1/applications/apply -> ApiResponse<ApplicationResponse>
   */
  apply: (data: ApplyPayload) =>
    apiClient.post<ApiWrapper<ApplyResponse> | ApplyResponse>("/applications/apply", data),

  /**
   * List all applications for the current authenticated candidate.
   * Backend exposes GET /api/v1/applications/me (no GET /applications endpoint).
   */
  list: (_page = 0, _size = 50) =>
    apiClient.get<
      ApiWrapper<ApplicationTrackingResponse[]> | PageResponse<ApplicationTrackingResponse>
    >("/applications/me"),

  /**
   * List all applications for the current authenticated user (flat list).
   * Matches BE: GET /api/v1/applications/me -> ApiResponse<List<ApplicationTrackingResponse>>
   */
  listMine: () =>
    apiClient.get<ApiWrapper<ApplicationTrackingResponse[]> | ApplicationTrackingResponse[]>(
      "/applications/me"
    ),

  /**
   * Get details for a single application.
   * Matches BE: GET /api/v1/applications/{id} -> ApiResponse<ApplicationResponse>
   */
  getDetail: (id: number) =>
    apiClient.get<ApiWrapper<ApplicationDetailResponse> | ApplicationDetailResponse>(
      `/applications/${id}`
    ),

  /**
   * Withdraw (delete) an application by its application ID.
   * Matches BE: DELETE /api/v1/applications/{id} -> 204 No Content
   */
  withdraw: (applicationId: number) =>
    apiClient.delete<void>(`/applications/${applicationId}`),
};
