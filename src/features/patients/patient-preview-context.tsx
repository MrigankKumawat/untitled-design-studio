import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

import {
  DEMO_CLINIC,
  initialPatients,
  nextPatientId,
  normalizeMobile,
  type NewPatient,
  type Patient,
} from "./data";
import { PatientPreviewContext } from "./patient-preview-store";

export function PatientPreviewProvider({ children }: { children: ReactNode }) {
  const [patients, setPatients] = useState(initialPatients);
  const patientsRef = useRef(patients);

  const addPatient = useCallback((input: NewPatient) => {
    const current = patientsRef.current;
    const existing = current.find(
      (patient) => normalizeMobile(patient.mobile) === normalizeMobile(input.mobile),
    );
    if (existing) return existing;

    const created: Patient = {
      ...input,
      id: nextPatientId(current),
      clinic: DEMO_CLINIC,
      balance: null,
    };
    const next = [created, ...current];
    patientsRef.current = next;
    setPatients(next);
    return created;
  }, []);

  const value = useMemo(() => ({ patients, addPatient }), [patients, addPatient]);
  return <PatientPreviewContext.Provider value={value}>{children}</PatientPreviewContext.Provider>;
}
