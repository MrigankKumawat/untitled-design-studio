import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboardPage } from "@/features/admin/pages/AdminDashboardPage";
import { requireAdminSession } from "@/features/admin/auth-context";

export const Route = createFileRoute("/admin/")({
  beforeLoad: ({ context }) =>
    typeof window === "undefined" ? undefined : requireAdminSession(context.queryClient),
  head: () => ({ meta: [{ title: "Central dashboard — PhysioFlow" }] }),
  component: AdminDashboardPage,
});
