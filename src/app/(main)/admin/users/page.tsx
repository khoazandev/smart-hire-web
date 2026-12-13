"use client";

import { adminUserApi, type AdminUserResponse } from "@/features/admin/api/admin-user-api";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useToastHelpers } from "@/shared/components/ui/toast";
import { getErrorMessage } from "@/shared/lib/api-error";
import { cn } from "@/shared/utils/cn";
import { fmtNumber } from "@/shared/utils/format";
import { AnimatePresence, motion } from "framer-motion";
import {
    AlertCircle,
    Ban,
    Building2,
    CalendarDays,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Eye,
    Filter,
    Loader2,
    Mail,
    MoreHorizontal,
    Phone,
    RefreshCw,
    Search,
    Shield,
    User,
    Users,
    X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

// ─── Types ───────────────────────────────────────────
type RoleTab = "ALL" | "CANDIDATE" | "HR" | "ADMIN";
type BackendRole = "CANDIDATE" | "HR" | "ADMIN";

// ─── Config ──────────────────────────────────────────
const ROLE_CONFIG: Record<BackendRole, { label: string; icon: typeof Users; color: string; bg: string }> = {
    CANDIDATE: { label: "Ứng viên", icon: User, color: "text-[#22c55e]", bg: "bg-[#22c55e]/15" },
    HR: { label: "Nhà tuyển dụng", icon: Building2, color: "text-violet-700", bg: "bg-violet-100" },
    ADMIN: { label: "Admin", icon: Shield, color: "text-rose-700", bg: "bg-rose-100" },
};

const ROLE_TABS: { key: RoleTab; label: string }[] = [
    { key: "ALL", label: "Tất cả" },
    { key: "CANDIDATE", label: "Ứng viên" },
    { key: "HR", label: "Nhà tuyển dụng" },
    { key: "ADMIN", label: "Admin" },
];

const PAGE_SIZE = 20;

function getInitials(fullName: string | null | undefined, email: string): string {
    const source = (fullName && fullName.trim()) || email;
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
}

function formatDate(iso: string | null | undefined): string {
    if (!iso) return "—";
    const parsed = new Date(iso);
    return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString("vi-VN");
}

// ─── Main Page ───────────────────────────────────────
export default function UserManagementPage() {
    const { user: currentUser } = useAuth();
    const toast = useToastHelpers();

    const [activeRole, setActiveRole] = useState<RoleTab>("ALL");
    const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [page, setPage] = useState(0);

    const [users, setUsers] = useState<AdminUserResponse[]>([]);
    const [totalElements, setTotalElements] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [openMenu, setOpenMenu] = useState<number | null>(null);
    const [busyUserId, setBusyUserId] = useState<number | null>(null);
    const [selectedUser, setSelectedUser] = useState<AdminUserResponse | null>(null);

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(0);
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    const fetchUsers = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const pageData = await adminUserApi.list({
                page,
                size: PAGE_SIZE,
                keyword: debouncedSearch || undefined,
                role: activeRole === "ALL" ? undefined : activeRole,
                active: activeFilter === "all" ? undefined : activeFilter === "active",
            });
            setUsers(pageData.content ?? []);
            setTotalElements(pageData.totalElements ?? 0);
            setTotalPages(pageData.totalPages ?? 0);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setIsLoading(false);
        }
    }, [page, debouncedSearch, activeRole, activeFilter]);

    useEffect(() => {
        void fetchUsers();
    }, [fetchUsers]);

    const handleRoleTabChange = (tab: RoleTab) => {
        setActiveRole(tab);
        setPage(0);
    };

    const handleToggleActive = async (target: AdminUserResponse) => {
        setBusyUserId(target.id);
        setOpenMenu(null);
        try {
            const updated = await adminUserApi.toggleActive(target.id);
            setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
            if (selectedUser?.id === updated.id) {
                setSelectedUser(updated);
            }
            toast.success(
                updated.active ? "Đã mở khoá tài khoản" : "Đã khoá tài khoản",
                `${updated.fullName} (${updated.email})`
            );
        } catch (err) {
            toast.error("Không thể cập nhật trạng thái", getErrorMessage(err));
        } finally {
            setBusyUserId(null);
        }
    };

    const handleUpdateRole = async (target: AdminUserResponse, newRole: BackendRole) => {
        if (target.role === newRole) {
            setOpenMenu(null);
            return;
        }
        setBusyUserId(target.id);
        setOpenMenu(null);
        try {
            const updated = await adminUserApi.updateRole(target.id, newRole);
            setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
            if (selectedUser?.id === updated.id) {
                setSelectedUser(updated);
            }
            toast.success("Đã cập nhật vai trò", `${updated.fullName} → ${ROLE_CONFIG[newRole].label}`);
        } catch (err) {
            toast.error("Không thể đổi vai trò", getErrorMessage(err));
        } finally {
            setBusyUserId(null);
        }
    };

    const handleViewDetail = async (id: number) => {
        setOpenMenu(null);
        try {
            const detail = await adminUserApi.getById(id);
            setSelectedUser(detail);
        } catch (err) {
            toast.error("Không thể tải thông tin người dùng", getErrorMessage(err));
        }
    };

    const activeCountOnPage = users.filter((u) => u.active).length;
    const lockedCountOnPage = users.filter((u) => !u.active).length;

    return (
        <section className="relative z-10 pt-24 pb-12 md:pt-28">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-6 flex items-start justify-between gap-4"
                >
                    <div>
                        <div className="flex items-center gap-2">
                            <Users className="w-6 h-6 text-[#22c55e]" />
                            <h1 className="text-2xl font-bold text-[#1C252E]">Quản lý người dùng</h1>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">
                            {fmtNumber(totalElements)} người dùng — Quản lý tài khoản, vai trò và trạng thái
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => void fetchUsers()}
                        disabled={isLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                        <RefreshCw className={cn("w-3.5 h-3.5", isLoading && "animate-spin")} />
                        Làm mới
                    </button>
                </motion.div>

                {/* Role Tabs + Status Filter + Search */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6"
                >
                    <div className="flex flex-wrap items-center gap-3">
                        {/* Role Filter Tabs */}
                        <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
                            {ROLE_TABS.map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => handleRoleTabChange(tab.key)}
                                    className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                                        activeRole === tab.key
                                            ? "bg-white text-[#1C252E] shadow-sm"
                                            : "text-slate-500 hover:text-slate-700"
                                    )}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Status Filter */}
                        <select
                            aria-label="Lọc theo trạng thái tài khoản"
                            value={activeFilter}
                            onChange={(e) => {
                                setActiveFilter(e.target.value as "all" | "active" | "inactive");
                                setPage(0);
                            }}
                            className="px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#22c55e]/30"
                        >
                            <option value="all">Mọi trạng thái</option>
                            <option value="active">Hoạt động</option>
                            <option value="inactive">Bị khoá</option>
                        </select>
                    </div>

                    {/* Search */}
                    <div className="relative w-full md:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            aria-label="Tìm người dùng theo tên hoặc email"
                            placeholder="Tìm theo tên, email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#22c55e]/30 focus:border-[#22c55e]/30 transition-all"
                        />
                    </div>
                </motion.div>

                {/* Error Banner */}
                {error && (
                    <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                        <div className="flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => void fetchUsers()}
                            className="text-xs font-semibold underline hover:text-rose-900 cursor-pointer"
                        >
                            Thử lại
                        </button>
                    </div>
                )}

                {/* Table */}
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
                >
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/50">
                                    <th className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-5 py-3">Người dùng</th>
                                    <th className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 py-3">Vai trò</th>
                                    <th className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 py-3">Trạng thái</th>
                                    <th className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 py-3">Ngày tham gia</th>
                                    <th className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 py-3">Cập nhật cuối</th>
                                    <th className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 py-3 w-10"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={6} className="px-5 py-12 text-center">
                                            <Loader2 className="w-8 h-8 text-[#22c55e] animate-spin mx-auto mb-2" />
                                            <p className="text-sm text-slate-400 font-medium">Đang tải danh sách người dùng...</p>
                                        </td>
                                    </tr>
                                ) : (
                                    <AnimatePresence mode="popLayout">
                                        {users.map((user, i) => {
                                            const role = ROLE_CONFIG[user.role] ?? ROLE_CONFIG.CANDIDATE;
                                            const RoleIcon = role.icon;
                                            const isSelf = currentUser?.id === String(user.id);
                                            const isBusy = busyUserId === user.id;

                                            return (
                                                <motion.tr
                                                    key={user.id}
                                                    layout
                                                    initial={{ opacity: 0, x: -10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    exit={{ opacity: 0, x: 10 }}
                                                    transition={{ delay: i * 0.02 }}
                                                    className="border-b border-slate-50 hover:bg-[#22c55e]/10 transition-colors group"
                                                >
                                                    {/* User Info */}
                                                    <td className="px-5 py-3">
                                                        <div className="flex items-center gap-3">
                                                            <div
                                                                className={cn(
                                                                    "w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                                                                    user.role === "ADMIN"
                                                                        ? "bg-rose-100 text-rose-700"
                                                                        : user.role === "HR"
                                                                          ? "bg-violet-100 text-violet-700"
                                                                          : "bg-[#22c55e]/15 text-[#22c55e]"
                                                                )}
                                                            >
                                                                {getInitials(user.fullName, user.email)}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-semibold text-[#1C252E] group-hover:text-[#22c55e] transition-colors truncate">
                                                                    {user.fullName}
                                                                    {isSelf && (
                                                                        <span className="ml-1.5 text-[10px] font-semibold text-slate-400">(Bạn)</span>
                                                                    )}
                                                                </p>
                                                                <p className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                                                                    <Mail className="w-3 h-3 shrink-0" /> {user.email}
                                                                </p>
                                                                {user.phone && (
                                                                    <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                                                        <Phone className="w-3 h-3 shrink-0" /> {user.phone}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* Role */}
                                                    <td className="px-3 py-3">
                                                        <span className={cn("inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full", role.bg, role.color)}>
                                                            <RoleIcon className="w-3 h-3" />
                                                            {role.label}
                                                        </span>
                                                    </td>

                                                    {/* Status */}
                                                    <td className="px-3 py-3">
                                                        {user.active ? (
                                                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                                                                <CheckCircle2 className="w-3 h-3" />
                                                                Hoạt động
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                                                                <Ban className="w-3 h-3" />
                                                                Bị khoá
                                                            </span>
                                                        )}
                                                    </td>

                                                    {/* Joined Date */}
                                                    <td className="px-3 py-3">
                                                        <span className="text-xs text-slate-500 flex items-center gap-1">
                                                            <CalendarDays className="w-3 h-3" />
                                                            {formatDate(user.createdAt)}
                                                        </span>
                                                    </td>

                                                    {/* Updated At */}
                                                    <td className="px-3 py-3">
                                                        <span className="text-xs text-slate-500 flex items-center gap-1">
                                                            <Clock className="w-3 h-3" />
                                                            {formatDate(user.updatedAt)}
                                                        </span>
                                                    </td>

                                                    {/* Actions */}
                                                    <td className="px-3 py-3 relative">
                                                        <button
                                                            type="button"
                                                            aria-label={`Tùy chọn cho ${user.fullName}`}
                                                            disabled={isBusy}
                                                            onClick={() => setOpenMenu(openMenu === user.id ? null : user.id)}
                                                            className="p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                                                        >
                                                            {isBusy ? (
                                                                <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                                                            ) : (
                                                                <MoreHorizontal className="w-4 h-4 text-slate-400" />
                                                            )}
                                                        </button>
                                                        <AnimatePresence>
                                                            {openMenu === user.id && (
                                                                <motion.div
                                                                    initial={{ opacity: 0, scale: 0.95 }}
                                                                    animate={{ opacity: 1, scale: 1 }}
                                                                    exit={{ opacity: 0, scale: 0.95 }}
                                                                    className="absolute right-3 top-10 z-50 bg-white rounded-xl shadow-lg border border-slate-100 py-1.5 w-48"
                                                                >
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => void handleViewDetail(user.id)}
                                                                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-[#22c55e]/10 hover:text-[#22c55e] transition-colors cursor-pointer"
                                                                    >
                                                                        <Eye className="w-3.5 h-3.5" /> Xem chi tiết
                                                                    </button>

                                                                    {!isSelf && (
                                                                        <>
                                                                            <div className="my-1 border-t border-slate-100" />
                                                                            <p className="px-3 py-1 text-[10px] font-semibold uppercase text-slate-400">
                                                                                Đổi vai trò
                                                                            </p>
                                                                            {(["CANDIDATE", "HR", "ADMIN"] as BackendRole[]).map((roleOption) => (
                                                                                <button
                                                                                    key={roleOption}
                                                                                    type="button"
                                                                                    disabled={user.role === roleOption}
                                                                                    onClick={() => void handleUpdateRole(user, roleOption)}
                                                                                    className={cn(
                                                                                        "w-full flex items-center justify-between px-3 py-1.5 text-xs transition-colors",
                                                                                        user.role === roleOption
                                                                                            ? "text-slate-400 cursor-default"
                                                                                            : "text-slate-700 hover:bg-[#22c55e]/10 hover:text-[#22c55e] cursor-pointer"
                                                                                    )}
                                                                                >
                                                                                    <span>{ROLE_CONFIG[roleOption].label}</span>
                                                                                    {user.role === roleOption && (
                                                                                        <CheckCircle2 className="w-3 h-3 text-[#22c55e]" />
                                                                                    )}
                                                                                </button>
                                                                            ))}
                                                                            <div className="my-1 border-t border-slate-100" />
                                                                            {user.active ? (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => void handleToggleActive(user)}
                                                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                                                                >
                                                                                    <Ban className="w-3.5 h-3.5" /> Khoá tài khoản
                                                                                </button>
                                                                            ) : (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => void handleToggleActive(user)}
                                                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                                                                                >
                                                                                    <CheckCircle2 className="w-3.5 h-3.5" /> Mở khoá
                                                                                </button>
                                                                            )}
                                                                        </>
                                                                    )}
                                                                </motion.div>
                                                            )}
                                                        </AnimatePresence>
                                                    </td>
                                                </motion.tr>
                                            );
                                        })}
                                    </AnimatePresence>
                                )}

                                {!isLoading && users.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-5 py-12 text-center">
                                            <Filter className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                                            <p className="text-sm text-slate-400 font-medium">Không tìm thấy người dùng nào</p>
                                            <p className="text-xs text-slate-300 mt-1">Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer + Pagination */}
                    <div className="px-5 py-3 bg-slate-50/50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-[10px] text-slate-400">
                            Hiển thị {users.length} / {fmtNumber(totalElements)} người dùng
                        </span>
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-emerald-600 flex items-center gap-0.5">
                                    <CheckCircle2 className="w-3 h-3" /> {activeCountOnPage} hoạt động
                                </span>
                                <span className="text-slate-200">•</span>
                                <span className="text-[10px] text-rose-600 flex items-center gap-0.5">
                                    <Ban className="w-3 h-3" /> {lockedCountOnPage} bị khoá
                                </span>
                            </div>

                            {totalPages > 1 && (
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        aria-label="Trang trước"
                                        disabled={page <= 0 || isLoading}
                                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                                        className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronLeft className="w-3.5 h-3.5" />
                                    </button>
                                    <span className="text-[11px] font-medium text-slate-500 px-1.5">
                                        {page + 1} / {totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        aria-label="Trang sau"
                                        disabled={page + 1 >= totalPages || isLoading}
                                        onClick={() => setPage((p) => p + 1)}
                                        className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* User Detail Modal */}
            <AnimatePresence>
                {selectedUser && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                        onClick={() => setSelectedUser(null)}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-bold text-[#1C252E]">Chi tiết người dùng</h2>
                                <button
                                    type="button"
                                    aria-label="Đóng chi tiết người dùng"
                                    onClick={() => setSelectedUser(null)}
                                    className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <dl className="space-y-2.5 text-sm">
                                <div className="flex justify-between gap-2">
                                    <dt className="text-slate-400">ID</dt>
                                    <dd className="font-medium text-[#1C252E]">#{selectedUser.id}</dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt className="text-slate-400">Họ tên</dt>
                                    <dd className="font-medium text-[#1C252E]">{selectedUser.fullName}</dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt className="text-slate-400">Email</dt>
                                    <dd className="font-medium text-[#1C252E]">{selectedUser.email}</dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt className="text-slate-400">Số điện thoại</dt>
                                    <dd className="font-medium text-[#1C252E]">{selectedUser.phone || "—"}</dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt className="text-slate-400">Vai trò</dt>
                                    <dd className="font-medium text-[#1C252E]">
                                        {ROLE_CONFIG[selectedUser.role]?.label ?? selectedUser.role}
                                    </dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt className="text-slate-400">Trạng thái</dt>
                                    <dd className={selectedUser.active ? "font-semibold text-emerald-600" : "font-semibold text-rose-600"}>
                                        {selectedUser.active ? "Hoạt động" : "Bị khoá"}
                                    </dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt className="text-slate-400">Ngày tạo</dt>
                                    <dd className="font-medium text-[#1C252E]">{formatDate(selectedUser.createdAt)}</dd>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <dt className="text-slate-400">Cập nhật</dt>
                                    <dd className="font-medium text-[#1C252E]">{formatDate(selectedUser.updatedAt)}</dd>
                                </div>
                            </dl>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </section>
    );
}
