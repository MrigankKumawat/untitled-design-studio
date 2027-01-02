import { createFileRoute } from "@tanstack/react-router";
import { ClinicListPage } from "@/features/clinics/pages/ClinicListPage";
import { requireAdminSession } from "@/features/admin/auth-context";

export const Route = createFileRoute("/admin/clinics/")({
  beforeLoad: ({ context }) =>
    typeof window === "undefined" ? undefined : requireAdminSession(context.queryClient),
  head: () => ({ meta: [{ title: "Clinics — PhysioFlow" }] }),
  component: ClinicListPage,
});
