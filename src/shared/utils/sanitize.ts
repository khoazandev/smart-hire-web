/**
 * ═══════════════════════════════════════════════════════════
 *  HTML Sanitizer — wraps DOMPurify for safe rendering
 *
 *  Use this whenever you need to render user-generated HTML
 *  via dangerouslySetInnerHTML to prevent XSS attacks.
 * ═══════════════════════════════════════════════════════════
 */

import DOMPurify from "dompurify";

export const BASE_PATH = "/smart-hire-web";

/** Prepend Next.js basePath for raw window.location / unoptimized asset paths. */
export function withBasePath(path: string): string {
    if (!path) return BASE_PATH;
    if (path.startsWith(BASE_PATH + "/") || path === BASE_PATH) return path;
    const normalized = path.startsWith("/") ? path : `/${path}`;
    return `${BASE_PATH}${normalized}`;
}

/**
 * Validate and normalize an external HTTP(S) URL.
 * Blocks javascript:, data:, vbscript:, relative paths, and control characters.
 * Returns undefined if invalid.
 */
export function toSafeHttpUrl(rawUrl: string | null | undefined): string | undefined {
    if (!rawUrl || typeof rawUrl !== "string") return undefined;
    const trimmed = rawUrl.trim();
    if (!trimmed || trimmed.startsWith("/") || /[\u0000-\u001f\u007f]/.test(trimmed)) {
        return undefined;
    }

    const hasExplicitHttp = /^https?:\/\//i.test(trimmed);
    const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
    const isSchemelessHostPort = /^[a-zA-Z0-9.-]+:\d+(?:[/?#]|$)/.test(trimmed);

    // Reject any non-http(s) scheme (e.g. javascript:, data:, file:, vbscript:)
    if (hasScheme && !hasExplicitHttp && !isSchemelessHostPort) {
        return undefined;
    }

    const candidate = hasExplicitHttp ? trimmed : `https://${trimmed}`;

    try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            return undefined;
        }
        // For schemeless inputs, require a domain with a dot (or localhost) so plain text isn't linkified
        if (!hasExplicitHttp && !parsed.hostname.includes(".") && parsed.hostname !== "localhost") {
            return undefined;
        }
        return parsed.toString();
    } catch {
        return undefined;
    }
}

/**
 * Validate an internal post-login redirect path to prevent open redirects.
 * Accepts only same-origin relative paths starting with a single "/"
 * and rejects protocol-relative ("//"), backslash ("/\\"), scheme, or control characters.
 */
export function getSafeRedirectPath(rawPath: string | null | undefined, fallback: string): string {
    if (!rawPath || typeof rawPath !== "string") return fallback;
    const trimmed = rawPath.trim();
    if (
        !trimmed.startsWith("/") ||
        trimmed.startsWith("//") ||
        trimmed.startsWith("/\\") ||
        trimmed.includes("://") ||
        trimmed.includes("\\") ||
        /[\u0000-\u001f\u007f]/.test(trimmed)
    ) {
        return fallback;
    }
    try {
        const resolved = new URL(trimmed, "https://example.invalid");
        if (resolved.origin !== "https://example.invalid") {
            return fallback;
        }
        let safePath = `${resolved.pathname}${resolved.search}${resolved.hash}`;
        if (safePath === BASE_PATH) {
            safePath = "/";
        } else if (safePath.startsWith(`${BASE_PATH}/`)) {
            safePath = safePath.slice(BASE_PATH.length);
        }
        // Re-validate after stripping basePath to block "/smart-hire-web//evil.com" bypasses
        if (
            !safePath.startsWith("/") ||
            safePath.startsWith("//") ||
            safePath.startsWith("/\\") ||
            safePath.includes("\\")
        ) {
            return fallback;
        }
        return safePath;
    } catch {
        return fallback;
    }
}

let domPurifyHookRegistered = false;

function ensureDomPurifyHook() {
    if (domPurifyHookRegistered || typeof window === "undefined") return;
    domPurifyHookRegistered = true;
    DOMPurify.addHook("afterSanitizeAttributes", (node) => {
        if (node.tagName === "A") {
            node.setAttribute("target", "_blank");
            node.setAttribute("rel", "noopener noreferrer");
        }
    });
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * Sanitize an HTML string, removing any potentially dangerous
 * elements/attributes (scripts, event handlers, iframes, inline styles, etc.)
 *
 * Allowed: standard formatting tags (p, b, i, ul, ol, li, a, h1–h6, br, span, div, strong, em, table, etc.)
 * Blocked: script, iframe, object, embed, form, input, style, on* attributes
 */
export function sanitizeHtml(dirty: string | null | undefined): string {
    if (!dirty || typeof dirty !== "string") return "";

    if (typeof window === "undefined") {
        // SSR fallback — escape HTML safely (prevents unclosed-tag XSS bypasses)
        return escapeHtml(dirty);
    }

    ensureDomPurifyHook();

    return DOMPurify.sanitize(dirty, {
        ALLOWED_TAGS: [
            "p", "br", "b", "i", "u", "s", "em", "strong", "small",
            "h1", "h2", "h3", "h4", "h5", "h6",
            "ul", "ol", "li",
            "a", "span", "div", "blockquote", "pre", "code",
            "table", "thead", "tbody", "tr", "th", "td",
            "img", "hr", "sup", "sub",
        ],
        ALLOWED_ATTR: [
            "href", "target", "rel", "class",
            "src", "alt", "width", "height",
            "colspan", "rowspan",
        ],
        ADD_ATTR: ["target", "rel"],
        FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "textarea", "select", "button", "style"],
        FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover", "onfocus", "onblur", "style"],
    });
}
