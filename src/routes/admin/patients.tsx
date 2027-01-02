import { createFileRoute } from "@tanstack/react-router";
import { AdminPatientDirectoryPage } from "@/features/admin/pages/AdminPatientDirectoryPage";
import { requireAdminSession } from "@/features/admin/auth-context";

export const Route = createFileRoute("/admin/patients")({
  beforeLoad: ({ context }) =>
    typeof window === "undefined" ? undefined : requireAdminSession(context.queryClient),
  head: () => ({ meta: [{ title: "Patient directory — PhysioFlow" }] }),
  component: AdminPatientDirectoryPage,
});
