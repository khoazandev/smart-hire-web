"use client";

import { cn } from "@/shared/utils/cn";
import { fmtNumber } from "@/shared/utils/format";
import { motion } from "framer-motion";
import {
ArrowDown,
FileSearch,
Gift,
TrendingDown,
TrendingUp,
UserCheck,
Users,
Video,
} from "lucide-react";

// ─── Stage Data ──────────────────────────────────────
export interface FunnelStage {
    readonly id: string;
    readonly label: string;
    readonly count: number;
    readonly icon: typeof Users;
    readonly color: string;
    readonly bg: string;
    readonly barColor: string;
}

export const defaultFunnelStages: FunnelStage[] = [
    { id: "applied", label: "Ứng tuyển", count: 1284, icon: Users, color: "text-[#22c55e]", bg: "bg-[#22c55e]/10 dark:bg-[#22c55e]/20", barColor: "bg-[#22c55e]" },
    { id: "screened", label: "Sàng lọc", count: 642, icon: FileSearch, color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-900/20", barColor: "bg-violet-500" },
    { id: "interview", label: "Phỏng vấn", count: 198, icon: Video, color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/20", barColor: "bg-amber-500" },
    { id: "offer", label: "Offer", count: 45, icon: Gift, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/20", barColor: "bg-emerald-500" },
    { id: "hired", label: "Tuyển dụng", count: 32, icon: UserCheck, color: "text-rose-600", bg: "bg-rose-50 dark:bg-rose-900/20", barColor: "bg-rose-500" },
];

// ─── Conversion Arrow ────────────────────────────────
function ConversionArrow({ from, to, delay }: { readonly from: number; readonly to: number; readonly delay: number }) {
    const rate = from > 0 ? Math.round((to / from) * 100) : 0;
    const isGood = rate >= 50;

    return (
        <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay }}
            className="flex flex-col items-center gap-0.5 py-1"
        >
            <ArrowDown className="w-4 h-4 text-[#C4CDD5] dark:text-[#637381]" />
            <div className={cn(
                "flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                isGood ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400" : "bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400"
            )}>
                {isGood ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                {rate}%
            </div>
        </motion.div>
    );
}

// ─── Funnel Component ────────────────────────────────
export default function FunnelByStage({
    stages = defaultFunnelStages,
    title = "Phễu tuyển dụng",
}: {
    readonly stages?: FunnelStage[];
    readonly title?: string;
}) {
    const findStageCount = (id: string) =>
        stages.find((s) => s.id.toLowerCase() === id)?.count;
    const maxCount = Math.max(0, ...stages.map((s) => s.count));
    const appliedCount = findStageCount("applied") ?? stages[0]?.count ?? 0;
    const screenedOrInterviewCount =
        findStageCount("screened") ??
        findStageCount("interview") ??
        stages[1]?.count ??
        0;
    const offerOrInterviewCount =
        findStageCount("offer") ??
        findStageCount("interview") ??
        0;
    const hiredCount = findStageCount("hired") ?? 0;
    const hireRate = appliedCount > 0 ? Math.round((hiredCount / appliedCount) * 100) : 0;
    const screenRate = appliedCount > 0 ? Math.round((screenedOrInterviewCount / appliedCount) * 100) : 0;
    const offerAcceptRate = offerOrInterviewCount > 0 ? Math.round((hiredCount / offerOrInterviewCount) * 100) : 0;

    return (
        <div className="bg-white dark:bg-[#1C252E] rounded-2xl border border-[rgba(145,158,171,0.12)] dark:border-white/[0.08] shadow-sm p-5">
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
                <h3 className="text-sm font-bold text-[#1C252E] dark:text-white">{title}</h3>
                <span className="text-xs text-[#919EAB]">
                    Tổng: {fmtNumber(stages[0]?.count ?? 0)} → {fmtNumber(stages[stages.length - 1]?.count ?? 0)}
                </span>
            </div>

            {/* Vertical Funnel */}
            <div className="space-y-0">
                {stages.map((stage, i) => {
                    const Icon = stage.icon;
                    const barWidth = maxCount > 0 && stage.count > 0 ? Math.max((stage.count / maxCount) * 100, 8) : 0;
                    const dropOff = i > 0 ? stages[i - 1].count - stage.count : 0;

                    return (
                        <div key={stage.id}>
                            {/* Conversion arrow between stages */}
                            {i > 0 && (
                                <ConversionArrow
                                    from={stages[i - 1].count}
                                    to={stage.count}
                                    delay={0.15 + i * 0.1}
                                />
                            )}

                            {/* Stage Row */}
                            <motion.div
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.1 + i * 0.1 }}
                                className="flex items-center gap-3 group"
                            >
                                {/* Icon */}
                                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0", stage.bg)}>
                                    <Icon className={cn("w-4.5 h-4.5", stage.color)} />
                                </div>

                                {/* Bar + Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-xs font-semibold text-[#1C252E] dark:text-white">{stage.label}</span>
                                        <div className="flex items-center gap-2">
                                            {dropOff > 0 && (
                                                <span className="text-[10px] text-[#C4CDD5] dark:text-[#637381]">
                                                    -{fmtNumber(dropOff)}
                                                </span>
                                            )}
                                            <span className="text-sm font-bold text-[#1C252E] dark:text-white">
                                                {fmtNumber(stage.count)}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="h-3 bg-[rgba(145,158,171,0.12)] dark:bg-white/[0.06] rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${barWidth}%` }}
                                            transition={{ duration: 0.8, delay: 0.2 + i * 0.12, ease: "easeOut" }}
                                            className={cn("h-full rounded-full", stage.barColor)}
                                        />
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    );
                })}
            </div>

            {/* Summary */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="mt-5 pt-4 border-t border-[rgba(145,158,171,0.12)] dark:border-white/[0.08]">
                <div className="grid grid-cols-3 gap-3 text-center">
                    <div>
                        <p className="text-lg font-bold text-[#1C252E] dark:text-white">
                            {hireRate}%
                        </p>
                        <p className="text-[10px] text-[#919EAB]">Tỉ lệ tuyển</p>
                    </div>
                    <div>
                        <p className="text-lg font-bold text-[#1C252E] dark:text-white">
                            {screenRate}%
                        </p>
                        <p className="text-[10px] text-[#919EAB]">Qua sàng lọc</p>
                    </div>
                    <div>
                        <p className="text-lg font-bold text-[#1C252E] dark:text-white">
                            {offerAcceptRate}%
                        </p>
                        <p className="text-[10px] text-[#919EAB]">Accept offer</p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}

