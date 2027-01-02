import { createFileRoute } from "@tanstack/react-router";

import { TreatmentListPage } from "@/features/treatments/pages/TreatmentListPage";

export const Route = createFileRoute("/treatments/")({
  head: () => ({ meta: [{ title: "Treatment sessions — PhysioFlow" }] }),
  component: TreatmentListPage,
});
