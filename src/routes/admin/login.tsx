import { createFileRoute } from "@tanstack/react-router";
import { AdminLoginPage } from "@/features/admin/pages/AdminLoginPage";

export const Route = createFileRoute("/admin/login")({
  head: () => ({ meta: [{ title: "Administrator sign in — PhysioFlow" }] }),
  component: AdminLoginPage,
});
