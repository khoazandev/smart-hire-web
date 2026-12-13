/**
 * Helpers for safely unwrapping backend ApiResponse<T> envelopes while remaining
 * backward-compatible with plain DTOs or legacy paginated `{ content: T[] }` shapes.
 */

export function unwrapApiPayload<T>(raw: T | { success: boolean; data: T }): T {
  if (raw && typeof raw === "object" && "data" in raw && "success" in raw) {
    return (raw as { data: T }).data;
  }
  return raw as T;
}

export function extractListPayload<T>(raw: unknown): T[] {
  if (!raw) return [];
  const unwrapped = unwrapApiPayload(raw as { success: boolean; data: unknown });
  if (Array.isArray(unwrapped)) return unwrapped as T[];
  if (unwrapped && typeof unwrapped === "object" && "content" in unwrapped) {
    const content = (unwrapped as { content?: unknown }).content;
    return Array.isArray(content) ? (content as T[]) : [];
  }
  return [];
}
