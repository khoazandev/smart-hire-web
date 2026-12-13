"use client";
import { CVAnalysisBoard } from "@/features/cv/components/analysis/CVAnalysisBoard";
import { useParams } from "next/navigation";

export function CVAnalysisClient() {
    const params = useParams();
    const rawId = typeof params.id === "string" ? params.id : "";
    const parsedId = Number(rawId);

    if (!rawId || !Number.isInteger(parsedId) || parsedId <= 0) {
        return <div className="p-8 text-center text-sm text-red-500">ID CV không hợp lệ.</div>;
    }

    return (
        <div className="h-[calc(100vh-80px)] overflow-hidden bg-[rgba(145,158,171,0.04)] dark:bg-[rgba(145,158,171,0.02)] pt-6">
            <CVAnalysisBoard cvFileId={parsedId} />
        </div>
    );
}
