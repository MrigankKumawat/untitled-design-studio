export const treatmentStatuses = ["scheduled", "completed", "cancelled"] as const;

export type TreatmentStatus = (typeof treatmentStatuses)[number];

// `patient` is the local preview's patient key; the backend field is a Patient FK.
export type TreatmentSession = {
  id: number;
  patient: string;
  treatment_date: string;
  description: string;
  status: TreatmentStatus;
  session_charge: number;
};

export type NewTreatmentSession = Omit<TreatmentSession, "id">;

export type TreatmentSessionErrors = Partial<
  Record<"patient" | "treatment_date" | "status" | "session_charge", string>
>;
