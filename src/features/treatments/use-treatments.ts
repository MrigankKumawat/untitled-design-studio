import { useContext } from "react";

import { TreatmentPreviewContext } from "./treatment-preview-store";

export function useTreatments() {
  const context = useContext(TreatmentPreviewContext);
  if (!context) throw new Error("useTreatments must be used inside TreatmentPreviewProvider.");
  return context;
}
