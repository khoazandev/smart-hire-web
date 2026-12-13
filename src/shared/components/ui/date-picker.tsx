"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Calendar,ChevronLeft,ChevronRight } from "lucide-react";
import * as React from "react";

interface DatePickerProps {
    label?: string;
    value?: string; // Format: YYYY-MM
    onChange?: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
    minDate?: string;
    maxDate?: string;
}

const MONTHS = [
    "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4",
    "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8",
    "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12",
];

export function DatePicker({
    label,
    value,
    onChange,
    placeholder = "Chọn tháng/năm",
    disabled = false,
    className,
    minDate,
    maxDate,
}: DatePickerProps) {
    const [isOpen, setIsOpen] = React.useState(false);
    const [viewYear, setViewYear] = React.useState(() => {
        if (value) {
            const parts = value.split("-");
            const y = parseInt(parts[0]);
            return isNaN(y) ? new Date().getFullYear() : y;
        }
        return new Date().getFullYear();
    });

    const containerRef = React.useRef<HTMLDivElement>(null);

    // Parse current value — handles both "YYYY-MM" and "YYYY" formats
    const valueParts = value ? value.split("-") : [];
    const selectedYear = valueParts.length > 0 ? parseInt(valueParts[0]) : null;
    const selectedMonth = valueParts.length > 1 ? parseInt(valueParts[1]) - 1 : null;

    // Sync viewYear when external value changes
    React.useEffect(() => {
        if (selectedYear !== null && !Number.isNaN(selectedYear)) {
            setViewYear(selectedYear);
        }
    }, [selectedYear]);

    // Close on outside click
    React.useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen]);

    // Check if month is selectable
    const isMonthDisabled = (year: number, month: number) => {
        const dateStr = `${year}-${String(month + 1).padStart(2, "0")}`;
        if (minDate && dateStr < minDate) return true;
        if (maxDate && dateStr > maxDate) return true;
        return false;
    };

    const handleMonthSelect = (month: number, year: number = viewYear) => {
        if (isMonthDisabled(year, month)) return;
        const dateStr = `${year}-${String(month + 1).padStart(2, "0")}`;
        onChange?.(dateStr);
        setIsOpen(false);
    };

    const formatDisplayValue = () => {
        if (!value) return "";
        const parts = value.split("-");
        const year = parts[0];
        if (parts.length > 1) {
            const monthIdx = parseInt(parts[1]) - 1;
            const monthLabel = MONTHS[monthIdx];
            return monthLabel ? `${monthLabel} ${year}` : year;
        }
        return year;
    };

    return (
        <div ref={containerRef} className={cn("relative", className)}>
            {label && (
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {label}
                </label>
            )}

            {/* Trigger Button */}
            <button
                type="button"
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all duration-200",
                    "bg-transparent text-sm",
                    disabled
                        ? "opacity-50 cursor-not-allowed bg-gray-100 dark:bg-zinc-800"
                        : "hover:border-[#22c55e]/30 dark:hover:border-[#22c55e]/30 cursor-pointer",
                    isOpen
                        ? "border-[#22c55e]/30 ring-2 ring-[#22c55e]/50"
                        : "border-gray-200 dark:border-zinc-800",
                    value ? "text-gray-900 dark:text-white" : "text-gray-400"
                )}
            >
                <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <span className="flex-1">
                    {value ? formatDisplayValue() : placeholder}
                </span>
            </button>

            {/* Dropdown */}
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute z-50 mt-2 w-full min-w-[280px] bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl shadow-xl p-4"
                >
                    {/* Year Selector */}
                    <div className="flex items-center justify-between mb-4">
                        <button
                            type="button"
                            onClick={() => setViewYear((y) => y - 1)}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
                        >
                            <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                        </button>
                        <span className="text-lg font-semibold text-gray-900 dark:text-white">
                            {viewYear}
                        </span>
                        <button
                            type="button"
                            onClick={() => setViewYear((y) => y + 1)}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
                        >
                            <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                        </button>
                    </div>

                    {/* Month Grid */}
                    <div className="grid grid-cols-3 gap-2">
                        {MONTHS.map((monthName, index) => {
                            const isSelected = selectedYear === viewYear && selectedMonth === index;
                            const isDisabled = isMonthDisabled(viewYear, index);

                            return (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() => !isDisabled && handleMonthSelect(index)}
                                    disabled={isDisabled}
                                    className={cn(
                                        "px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                                        isDisabled && "opacity-40 cursor-not-allowed",
                                        isSelected
                                            ? "bg-gradient-to-r from-[#22c55e] to-purple-500 text-white shadow-md"
                                            : "hover:bg-gray-100 dark:hover:bg-white/10 text-gray-700 dark:text-gray-300"
                                    )}
                                >
                                    {monthName.replace("Tháng ", "T")}
                                </button>
                            );
                        })}
                    </div>

                    {/* Quick Actions */}
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-200 dark:border-zinc-800">
                        <button
                            type="button"
                            onClick={() => {
                                const now = new Date();
                                const nowYear = now.getFullYear();
                                const nowMonth = now.getMonth();
                                setViewYear(nowYear);
                                if (!isMonthDisabled(nowYear, nowMonth)) {
                                    handleMonthSelect(nowMonth, nowYear);
                                }
                            }}
                            className="text-xs text-[#22c55e] dark:text-[#22c55e] hover:underline"
                        >
                            Hiện tại
                        </button>
                        {value && (
                            <button
                                type="button"
                                onClick={() => {
                                    onChange?.("");
                                    setIsOpen(false);
                                }}
                                className="text-xs text-gray-500 hover:text-red-500 transition-colors"
                            >
                                Xóa
                            </button>
                        )}
                    </div>
                </motion.div>
            )}
        </div>
    );
}

