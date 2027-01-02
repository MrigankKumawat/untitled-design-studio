import { createFileRoute } from "@tanstack/react-router";

import { PatientProfilePage } from "@/features/patients/pages/PatientProfilePage";

export const Route = createFileRoute("/patients/$patientId")({
  head: () => ({ meta: [{ title: "Patient profile — PhysioFlow" }] }),
  component: PatientProfilePage,
});
