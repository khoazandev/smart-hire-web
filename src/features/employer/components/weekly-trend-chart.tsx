"use client";

import type { WeeklyTrendItem } from "@/features/employer/api/dashboard-api";
import { useMemo } from "react";
import {
    Area,
    AreaChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
} from "recharts";

export function WeeklyTrendChart({ data }: { readonly data: WeeklyTrendItem[] }) {
    const formattedData = useMemo(
        () =>
            data.map((d) => ({
                ...d,
                labelDate: new Date(d.date).toLocaleDateString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                }),
            })),
        [data]
    );

    return (
        <div className="h-40 w-full mt-4 -ml-2">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <defs>
                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <XAxis
                        dataKey="labelDate"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#919EAB", fontSize: 10, fontWeight: 500 }}
                        dy={10}
                    />
                    <Tooltip
                        cursor={{ stroke: "rgba(145,158,171,0.2)", strokeWidth: 1, strokeDasharray: "4 4" }}
                        content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                                return (
                                    <div className="bg-white dark:bg-[#1C252E] border border-[rgba(145,158,171,0.12)] dark:border-white/[0.08] rounded-lg shadow-xl p-3">
                                        <p className="text-[10px] text-[#919EAB] mb-1 font-medium">{label}</p>
                                        <p className="text-sm font-bold text-[#1C252E] dark:text-white flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-[#22c55e]"></span>
                                            {payload[0].value} ứng viên
                                        </p>
                                    </div>
                                );
                            }
                            return null;
                        }}
                    />
                    <Area
                        type="monotone"
                        dataKey="count"
                        stroke="#22c55e"
                        strokeWidth={4}
                        fillOpacity={1}
                        fill="url(#colorCount)"
                        isAnimationActive={true}
                        animationDuration={1500}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}
