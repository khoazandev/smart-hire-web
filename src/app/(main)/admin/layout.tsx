"use client";

import { RouteGuard } from "@/features/auth/components/route-guard";

export default function AdminLayout({
    children,
}: {
    readonly children: React.ReactNode;
}) {
    return (
        <RouteGuard
            allowedRoles={["admin"]}
            loginPath="/admin-login"
            unauthorizedPath="/dashboard"
        >
            {children}
        </RouteGuard>
    );
}
