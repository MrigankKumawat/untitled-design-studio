import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/features/reports/pages/ReportsPage";
import { requireAdminSession } from "@/features/admin/auth-context";

export const Route = createFileRoute("/admin/reports")({
  beforeLoad: ({ context }) =>
    typeof window === "undefined" ? undefined : requireAdminSession(context.queryClient),
  head: () => ({ meta: [{ title: "Reports & analytics — PhysioFlow" }] }),
  component: ReportsPage,
});
