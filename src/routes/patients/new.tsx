import { createFileRoute } from "@tanstack/react-router";

import { AddPatientPage } from "@/features/patients/pages/AddPatientPage";

export const Route = createFileRoute("/patients/new")({
  head: () => ({ meta: [{ title: "Add patient — PhysioFlow" }] }),
  component: AddPatientPage,
});
