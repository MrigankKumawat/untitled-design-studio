import { createContext } from "react";

import type { NewPatient, Patient } from "./data";

export type PatientPreviewContextValue = {
  patients: Patient[];
  addPatient: (input: NewPatient) => Patient;
};

export const PatientPreviewContext = createContext<PatientPreviewContextValue | null>(null);
