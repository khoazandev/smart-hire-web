/**
 * Resolves a potentially relative avatar URL to an absolute URL.
 *
 * The backend stores avatar paths as relative strings like "avatars/uuid.png".
 * This helper prepends the server base URL + "/uploads/" when needed.
 *
 * @param url - The raw avatarUrl from the API (e.g. "avatars/abc.png" or "https://...")
 * @param fallback - Optional fallback URL when avatarUrl is null/undefined
 * @returns A fully qualified URL ready for <img src="...">
 */

import { getImageUrl } from "@/shared/lib/api-client";

const DEFAULT_FALLBACK =
  "https://api.dicebear.com/7.x/avataaars/svg?seed=smarthire";

export function resolveAvatarUrl(
  url: string | null | undefined,
  fallback: string = DEFAULT_FALLBACK
): string {
  return getImageUrl(url) ?? fallback;
}
