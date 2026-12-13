/**
 * ═══════════════════════════════════════════════════════════
 *  Job API — Endpoint wrappers for public job search
 *
 *  GET  /public/jobs            → searchJobs (filtered list)
 *  GET  /public/jobs/{id}       → getJobDetail
 * ═══════════════════════════════════════════════════════════
 */

import { apiClient } from "@/shared/lib/api-client";
import type { ApiWrapper } from "@/shared/types/api";
import type { JobResponse } from "../types/job-api-types";

// ─── BE DTO mirrors ──────────────────────────────────────



// ─── Search Params ────────────────────────────────────────
export interface JobSearchParams {
  keyword?: string;
  location?: string;
  jobLevel?: string;
  jobType?: string;
  salaryMin?: number;
  salaryMax?: number;
}

// ─── API Methods ─────────────────────────────────────────
export const jobApi = {
  /**
   * Search public jobs with optional filters.
   * Backend paginates (max 100/page, X-Total-Pages header); fetch every page
   * so callers keep receiving the full list.
   * ponytail: loads all pages up front; switch UI to server-side paging if job count grows large.
   */
  search: async (params: JobSearchParams = {}): Promise<JobResponse[]> => {
    const query = new URLSearchParams();
    if (params.keyword) query.set("keyword", params.keyword);
    if (params.location) query.set("location", params.location);
    if (params.jobLevel) query.set("jobLevel", params.jobLevel);
    if (params.jobType) query.set("jobType", params.jobType);
    if (params.salaryMin != null)
      query.set("salaryMin", String(params.salaryMin));
    if (params.salaryMax != null)
      query.set("salaryMax", String(params.salaryMax));

    query.set("size", "100");
    const fetchPage = (page: number) => {
      query.set("page", String(page));
      return apiClient.get<ApiWrapper<JobResponse[]>>(`/public/jobs?${query}`);
    };

    const first = await fetchPage(0);
    const totalPages = Number(first.headers["x-total-pages"]) || 1;
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(i + 1))
    );
    return [first, ...rest].flatMap((res) => res.data.data ?? []);
  },

  /**
   * Get a single job by ID (public endpoint).
   */
  getDetail: async (id: number): Promise<JobResponse> => {
    const res = await apiClient.get<ApiWrapper<JobResponse>>(
      `/public/jobs/${id}`
    );
    return res.data.data;
  },
};
