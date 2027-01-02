import { useContext } from "react";

import { PatientPreviewContext } from "./patient-preview-store";

export function usePatientPreview() {
  const context = useContext(PatientPreviewContext);
  if (!context) throw new Error("usePatientPreview must be used inside PatientPreviewProvider.");
  return context;
}
