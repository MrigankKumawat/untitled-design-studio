import { createFileRoute } from "@tanstack/react-router";
import { ClinicDetailPage } from "@/features/clinics/pages/ClinicDetailPage";
import { requireAdminSession } from "@/features/admin/auth-context";

export const Route = createFileRoute("/admin/clinics/$clinicId")({
  beforeLoad: ({ context }) =>
    typeof window === "undefined" ? undefined : requireAdminSession(context.queryClient),
  component: ClinicDetailPage,
});
