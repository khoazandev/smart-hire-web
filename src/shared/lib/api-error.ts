/**
 * ═══════════════════════════════════════════════════════════
 *  ApiError — Structured error class for API failures
 *  Thrown by Axios interceptors, caught by stores/consumers
 * ═══════════════════════════════════════════════════════════
 */

export class ApiError extends Error {
  /** Machine-readable error code (e.g. "UNAUTHORIZED", "VALIDATION_ERROR") */
  public readonly code: string;
  /** HTTP status code (0 for network errors) */
  public readonly status: number;
  /** Field-level validation errors from 400/422 responses */
  public readonly details?: Record<string, string[]>;

  constructor(
    code: string,
    status: number,
    message: string,
    details?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/**
 * Type-guard: checks if an unknown error is an ApiError instance
 */
export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

export interface ApiErrorPayload {
  code?: string;
  message?: string;
  errors?: Record<string, string | string[]>;
}

/**
 * Normalize backend field-level validation errors (`Record<string, string | string[]>`)
 * into `Record<string, string[]>` expected by `ApiError.details`.
 */
function normalizeFieldErrors(
  raw?: Record<string, string | string[]>
): Record<string, string[]> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const entries = Object.entries(raw);
  if (entries.length === 0) return undefined;
  const normalized: Record<string, string[]> = {};
  for (const [field, value] of entries) {
    if (Array.isArray(value)) {
      normalized[field] = value.map(String);
    } else if (typeof value === "string") {
      normalized[field] = [value];
    }
  }
  return Object.keys(normalized).length > 0 ? normalized : undefined;
}

/**
 * Map an HTTP status + backend ApiResponse payload into a structured `ApiError`.
 * Aligned with smart-hire-backend's GlobalExceptionHandler statuses & error codes.
 */
export function normalizeApiError(status: number, data?: ApiErrorPayload): ApiError {
  const serverMessage = typeof data?.message === "string" && data.message.trim() ? data.message : undefined;
  const fieldErrors = normalizeFieldErrors(data?.errors);

  if (status === 400) {
    const isValidation = data?.code === "VALIDATION_FAILED" || Boolean(fieldErrors);
    return new ApiError(
      isValidation ? "VALIDATION_ERROR" : "BAD_REQUEST",
      400,
      serverMessage ?? "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.",
      fieldErrors
    );
  }

  if (status === 401) {
    return new ApiError("UNAUTHORIZED", 401, serverMessage ?? "Phiên đăng nhập đã hết hạn.");
  }

  if (status === 403) {
    return new ApiError("FORBIDDEN", 403, serverMessage ?? "Bạn không có quyền thực hiện thao tác này.");
  }

  if (status === 404) {
    return new ApiError("NOT_FOUND", 404, serverMessage ?? "Không tìm thấy dữ liệu.");
  }

  if (status === 409) {
    return new ApiError("CONFLICT", 409, serverMessage ?? "Dữ liệu đã tồn tại.");
  }

  if (status === 413) {
    return new ApiError("PAYLOAD_TOO_LARGE", 413, serverMessage ?? "Tệp tải lên vượt quá dung lượng cho phép.");
  }

  if (status === 422) {
    return new ApiError(
      "VALIDATION_ERROR",
      422,
      serverMessage ?? "Dữ liệu không hợp lệ.",
      fieldErrors
    );
  }

  if (status === 429) {
    return new ApiError("TOO_MANY_REQUESTS", 429, serverMessage ?? "Quá nhiều yêu cầu. Vui lòng đợi một lát rồi thử lại.");
  }

  if (status >= 500) {
    return new ApiError(
      "SERVER_ERROR",
      status,
      serverMessage ?? "Đã xảy ra lỗi máy chủ. Vui lòng thử lại sau."
    );
  }

  return new ApiError(
    data?.code ?? "UNKNOWN_ERROR",
    status,
    serverMessage ?? "Đã xảy ra lỗi không xác định.",
    fieldErrors
  );
}

/**
 * Extract a user-friendly Vietnamese error message from any error.
 *
 * Priority:
 *   1. ApiError.message (set by the Axios interceptor, often from server)
 *   2. Status-based fallback for common codes
 *   3. Generic fallback for non-ApiError types
 */
export function getErrorMessage(
  err: unknown,
  fallback = "Đã có lỗi xảy ra. Vui lòng thử lại.",
): string {
  if (err instanceof ApiError) {
    // The interceptor already puts a Vietnamese message in `message`,
    // but if it's the raw "NETWORK_ERROR" code label, use a friendlier one.
    if (err.message && err.message !== err.code) return err.message;

    switch (err.status) {
      case 400: return "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.";
      case 401: return "Phiên đăng nhập đã hết hạn.";
      case 403: return "Bạn không có quyền thực hiện thao tác này.";
      case 404: return "Không tìm thấy dữ liệu.";
      case 409: return "Dữ liệu đã tồn tại.";
      case 422: return "Dữ liệu không hợp lệ.";
      case 429: return "Quá nhiều lần thử. Vui lòng đợi một lát.";
      default:  return err.status >= 500
        ? "Lỗi máy chủ. Vui lòng thử lại sau."
        : fallback;
    }
  }

  if (err instanceof TypeError && err.message.includes("fetch")) {
    return "Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng.";
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }

  return fallback;
}
