"use client";

import { useToastHelpers } from "@/shared/components/ui/toast";
import { getImageUrl } from "@/shared/lib/api-client";
import { motion } from "framer-motion";
import { Camera,Check,Upload } from "lucide-react";
import * as React from "react";

interface LogoUploadProps {
    currentLogo?: string;
    onLogoChange?: (urlOrFile: string | File | null) => void;
    size?: "sm" | "md" | "lg";
    editable?: boolean;
}

export function LogoUpload({
    currentLogo,
    onLogoChange,
    size = "lg",
    editable = true,
}: LogoUploadProps) {
    const [preview, setPreview] = React.useState<string | null>(null);
    const [isDragging, setIsDragging] = React.useState(false);
    const inputRef = React.useRef<HTMLInputElement>(null);
    const toast = useToastHelpers();

    const sizeClasses = {
        sm: "w-16 h-16",
        md: "w-24 h-24",
        lg: "w-32 h-32",
    };

    const iconSizes = {
        sm: "w-6 h-6",
        md: "w-8 h-8",
        lg: "w-10 h-10",
    };

    const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
    const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

    const handleFileSelect = (file: File) => {
        if (!editable) return;
        if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
            toast.error("Định dạng không hỗ trợ", "Chỉ chấp nhận ảnh PNG, JPG hoặc WEBP.");
            return;
        }
        if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
            toast.error("Ảnh quá lớn", "Kích thước logo tối đa 5MB.");
            return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
            const dataUrl = reader.result as string;
            setPreview(dataUrl);
            // Call with the actual File object to trigger multipart upload
            onLogoChange?.(file);
        };
        reader.readAsDataURL(file);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        if (!editable) return;
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) handleFileSelect(file);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        if (!editable) return;
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleClick = () => {
        if (editable) {
            inputRef.current?.click();
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) handleFileSelect(file);
    };

    const displayImage = preview ? preview : getImageUrl(currentLogo);

    return (
        <div
            className={`relative ${sizeClasses[size]} rounded-md overflow-hidden group`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
        >
            {/* Background */}
            <div
                className={`absolute inset-0 transition-all duration-300 ${isDragging
                    ? "bg-[#22c55e]/15 dark:bg-[#22c55e]/20 border-2 border-dashed border-[#22c55e]/30"
                    : displayImage
                        ? "bg-transparent"
                        : "bg-gradient-to-br from-[rgba(145,158,171,0.04)] to-white dark:from-[rgba(145,158,171,0.04)] dark:to-[#1C252E] border-2 border-dashed border-[#22c55e]/30 dark:border-white/[0.08]"
                    }`}
            />

            {/* Logo Image or Placeholder */}
            {displayImage ? (
                <img
                    src={displayImage}
                    alt="Company Logo"
                    className="absolute inset-0 w-full h-full object-cover"
                />
            ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-[#22c55e] dark:text-[#22c55e]">
                    <Upload className={iconSizes[size]} />
                    {size === "lg" && (
                        <span className="text-xs mt-1 font-medium">Upload Logo</span>
                    )}
                </div>
            )}

            {/* Edit Button Corner Overlay */}
            {editable && (
                <button
                    type="button"
                    onClick={handleClick}
                    aria-label="Đổi logo công ty"
                    className="absolute bottom-1 right-1 p-1.5 bg-white dark:bg-[#1C252E] rounded-full shadow border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-green-500 transition-colors z-10"
                    title="Đổi Logo"
                >
                    <Camera className="w-4 h-4" />
                </button>
            )}


            {/* Drag Indicator */}
            {isDragging && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="absolute inset-0 flex items-center justify-center bg-[#22c55e]/20"
                >
                    <div className="bg-white rounded-xl px-3 py-2 shadow-lg flex items-center gap-2">
                        <Check className="w-4 h-4 text-green-500" />
                        <span className="text-sm font-medium text-[#22c55e] dark:text-[#22c55e]">Thả để upload</span>
                    </div>
                </motion.div>
            )}

            {/* Hidden Input */}
            <input
                ref={inputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleInputChange}
                className="hidden"
            />
        </div>
    );
}

