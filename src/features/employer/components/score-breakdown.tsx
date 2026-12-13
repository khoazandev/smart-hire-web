// src/features/employer/components/score-breakdown.tsx
"use client";

import { motion } from "framer-motion";
import { AIAnalysis } from "../types/mock-applicants";

interface ScoreBreakdownProps {
    breakdown?: AIAnalysis["breakdown"] | null;
}

const clampScore = (val: unknown): number => {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(100, n));
};

export function ScoreBreakdown({ breakdown }: ScoreBreakdownProps) {
    if (!breakdown) return null;

    const getColor = (score: number) => {
        if (score >= 80) return "bg-green-500";
        if (score >= 50) return "bg-amber-500";
        return "bg-red-500";
    };

    const items = [
        { label: "Độ hợp Kỹ năng", score: clampScore(breakdown.skillMatch) },
        { label: "Kinh nghiệm", score: clampScore(breakdown.experienceMatch) },
        { label: "Độ hợp văn hóa", score: clampScore(breakdown.semanticMatch) },
    ];

    return (
        <div className="space-y-3 mt-6 pt-6 border-t border-[rgba(145,158,171,0.12)] dark:border-white/[0.08]">
            {items.map((item, index) => (
                <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium text-[#637381] dark:text-[#919EAB]">
                        <span>{item.label}</span>
                        <span>{item.score}%</span>
                    </div>
                    <div className="h-2 w-full bg-[rgba(145,158,171,0.12)] dark:bg-white/[0.06] rounded-full overflow-hidden">
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${item.score}%` }}
                            transition={{ duration: 0.8, delay: 0.2 + index * 0.1 }}
                            className={`h-full rounded-full ${getColor(item.score)}`}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
}
