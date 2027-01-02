import { createFileRoute } from "@tanstack/react-router";

import { PatientListPage } from "@/features/patients/pages/PatientListPage";

export const Route = createFileRoute("/patients/")({
  head: () => ({ meta: [{ title: "Patients — PhysioFlow" }] }),
  component: PatientListPage,
});
