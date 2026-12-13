"use client";

import { Button } from "@/shared/components/ui/button";
import { toSafeHttpUrl } from "@/shared/utils/sanitize";
import { AlertCircle,ExternalLink } from "lucide-react";

interface VideoCallEmbedProps {
    meetingUrl: string;
}

const EMBEDDABLE_VIDEO_HOSTS = new Set([
    "meet.jit.si",
    "8x8.vc",
]);

function parseMeetingUrl(rawUrl: string): { safeUrl: string; hostname: string } | null {
    const safeUrl = toSafeHttpUrl(rawUrl);
    if (!safeUrl) return null;
    try {
        const parsed = new URL(safeUrl);
        if (parsed.protocol !== "https:") return null;
        return { safeUrl: parsed.toString(), hostname: parsed.hostname.toLowerCase() };
    } catch {
        return null;
    }
}

export function VideoCallEmbed({ meetingUrl }: VideoCallEmbedProps) {
    const parsed = parseMeetingUrl(meetingUrl);

    if (!parsed) {
        return (
            <div className="flex flex-col items-center justify-center h-full bg-slate-50 dark:bg-[#141A21] p-6 text-center text-red-500 rounded-3xl border border-[rgba(145,158,171,0.12)]">
                <AlertCircle className="w-12 h-12 mb-4" />
                <p>Đường dẫn phòng họp không hợp lệ hoặc không an toàn.</p>
            </div>
        );
    }

    const isGoogleMeet =
        parsed.hostname === "meet.google.com" || parsed.hostname.endsWith(".meet.google.com");
    const isEmbeddable =
        EMBEDDABLE_VIDEO_HOSTS.has(parsed.hostname) || parsed.hostname.endsWith(".jit.si");

    if (isGoogleMeet || !isEmbeddable) {
        return (
            <div className="flex flex-col items-center justify-center h-full bg-slate-50 dark:bg-[#141A21] p-6 text-center rounded-3xl border border-[rgba(145,158,171,0.12)]">
                <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-3xl flex items-center justify-center mb-6">
                    {isGoogleMeet ? (
                        <img src="https://www.gstatic.com/meet/app_icon_192.png" alt="Google Meet" className="w-10 h-10" />
                    ) : (
                        <ExternalLink className="w-9 h-9 text-blue-600 dark:text-blue-400" />
                    )}
                </div>
                <h3 className="text-2xl font-bold text-[#1C252E] dark:text-white mb-4">
                    {isGoogleMeet ? "Tham gia qua Google Meet" : "Tham gia phòng họp trực tuyến"}
                </h3>
                <p className="text-[#637381] dark:text-[#919EAB] mb-8 max-w-md">
                    {isGoogleMeet
                        ? "Google Meet không hỗ trợ nhúng trực tiếp trên ứng dụng. Vui lòng bấm nút bên dưới để mở cuộc gọi trong tab mới."
                        : "Vui lòng bấm nút bên dưới để mở phòng họp trong tab mới."}
                </p>
                <a href={parsed.safeUrl} target="_blank" rel="noopener noreferrer">
                    <Button type="button" className="rounded-full px-8 py-6 text-lg bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20 flex gap-2 items-center transition-all hover:scale-105">
                        {isGoogleMeet ? "Mở Google Meet" : "Mở phòng họp"} <ExternalLink className="w-5 h-5" />
                    </Button>
                </a>
            </div>
        );
    }

    // Embed for trusted Jitsi / 8x8 video rooms
    return (
        <div className="w-full h-full rounded-2xl overflow-hidden border border-[rgba(145,158,171,0.12)] dark:border-white/[0.08] shadow-2xl bg-[#1C252E]">
            <iframe
                src={parsed.safeUrl}
                title="Phòng phỏng vấn trực tuyến"
                allow="camera; microphone; display-capture; autoplay"
                sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
                referrerPolicy="no-referrer"
                className="w-full h-full border-none"
                style={{ minHeight: "600px" }}
            />
        </div>
    );
}
