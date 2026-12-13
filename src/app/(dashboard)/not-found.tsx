import Link from "next/link";

export default function DashboardNotFound() {
    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-16 text-center">
            <p className="text-6xl font-black text-[#22C55E]/30 select-none mb-2">404</p>
            <h1 className="text-2xl font-bold text-[#1C252E] dark:text-white mb-2">
                Không tìm thấy trang
            </h1>
            <p className="text-sm sm:text-base text-[#637381] dark:text-[#919EAB] max-w-md mb-8">
                Nội dung bạn đang tìm trong bảng điều khiển không tồn tại hoặc đã bị xóa.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                    href="/dashboard"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white text-sm font-semibold transition-colors"
                >
                    Về Dashboard
                </Link>
                <Link
                    href="/jobs"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-[rgba(145,158,171,0.32)] dark:border-white/20 text-[#1C252E] dark:text-white text-sm font-semibold hover:bg-[rgba(145,158,171,0.08)] transition-colors"
                >
                    Khám phá việc làm
                </Link>
            </div>
        </div>
    );
}
