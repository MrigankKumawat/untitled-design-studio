import { createFileRoute } from "@tanstack/react-router";

import { AddTreatmentSessionPage } from "@/features/treatments/pages/AddTreatmentSessionPage";

export const Route = createFileRoute("/treatments/new")({
  head: () => ({ meta: [{ title: "Add treatment session — PhysioFlow" }] }),
  component: AddTreatmentSessionPage,
});
