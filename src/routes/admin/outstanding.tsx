import { createFileRoute } from "@tanstack/react-router";
import { OutstandingPaymentsPage } from "@/features/admin/pages/OutstandingPaymentsPage";
import { requireAdminSession } from "@/features/admin/auth-context";

export const Route = createFileRoute("/admin/outstanding")({
  beforeLoad: ({ context }) =>
    typeof window === "undefined" ? undefined : requireAdminSession(context.queryClient),
  head: () => ({ meta: [{ title: "Outstanding payments — PhysioFlow" }] }),
  component: OutstandingPaymentsPage,
});
