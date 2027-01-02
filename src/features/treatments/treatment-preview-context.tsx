import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

import { usePatientPreview } from "../patients/use-patient-preview";
import { initialTreatmentSessions, nextTreatmentSessionId, validateTreatmentSession } from "./data";
import { TreatmentPreviewContext } from "./treatment-preview-store";
import type { NewTreatmentSession, TreatmentSession } from "./types";

export function TreatmentPreviewProvider({ children }: { children: ReactNode }) {
  const { patients } = usePatientPreview();
  const [sessions, setSessions] = useState(initialTreatmentSessions);
  const sessionsRef = useRef(sessions);

  const addTreatmentSession = useCallback(
    (input: NewTreatmentSession): TreatmentSession | null => {
      if (Object.keys(validateTreatmentSession(input, patients)).length > 0) return null;

      const created: TreatmentSession = {
        ...input,
        id: nextTreatmentSessionId(sessionsRef.current),
      };
      const next = [created, ...sessionsRef.current];
      sessionsRef.current = next;
      setSessions(next);
      return created;
    },
    [patients],
  );

  const value = useMemo(() => ({ sessions, addTreatmentSession }), [sessions, addTreatmentSession]);
  return (
    <TreatmentPreviewContext.Provider value={value}>{children}</TreatmentPreviewContext.Provider>
  );
}
