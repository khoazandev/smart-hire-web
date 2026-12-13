/**
 * ═══════════════════════════════════════════════════════════
 *  Download File Utility
 *
 *  Trigger browser download given a Blob payload.
 * ═══════════════════════════════════════════════════════════
 */

export function downloadBlob(blob: Blob, filename: string) {
    // Create a temporary URL preserving the original Blob MIME type
    const url = window.URL.createObjectURL(blob);

    // Create a hidden link
    const link = document.createElement("a");
    link.href = url;

    // Set the filename
    link.setAttribute("download", filename);

    // Add to body, click, and clean up
    document.body.appendChild(link);
    link.click();

    // Clean up DOM node immediately and defer URL revocation so browser finishes starting the download
    link.parentNode?.removeChild(link);
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}
