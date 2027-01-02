import { createContext } from "react";

import type { NewTreatmentSession, TreatmentSession } from "./types";

export type TreatmentPreviewContextValue = {
  sessions: TreatmentSession[];
  addTreatmentSession: (input: NewTreatmentSession) => TreatmentSession | null;
};

export const TreatmentPreviewContext = createContext<TreatmentPreviewContextValue | null>(null);
