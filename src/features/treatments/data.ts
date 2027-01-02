import type { Patient } from "../patients/data";
import type { NewTreatmentSession, TreatmentSession, TreatmentSessionErrors } from "./types";
import { treatmentStatuses } from "./types";

export const initialTreatmentSessions: TreatmentSession[] = [
  {
    id: 1,
    patient: "PT-0248",
    treatment_date: "2026-06-18",
    description: "IFT + exercise",
    status: "completed",
    session_charge: 500,
  },
  {
    id: 2,
    patient: "PT-0248",
    treatment_date: "2026-06-20",
    description: "Manual therapy",
    status: "scheduled",
    session_charge: 500,
  },
  {
    id: 3,
    patient: "PT-0182",
    treatment_date: "2026-06-19",
    description: "Exercise therapy",
    status: "completed",
    session_charge: 700,
  },
];

export function isValidTreatmentDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return (
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day)
  );
}

export function validateTreatmentSession(
  input: NewTreatmentSession,
  patients: readonly Patient[],
): TreatmentSessionErrors {
  const errors: TreatmentSessionErrors = {};
  if (!input.patient || !patients.some((patient) => patient.id === input.patient)) {
    errors.patient = "Select an existing patient.";
  }
  if (!isValidTreatmentDate(input.treatment_date)) {
    errors.treatment_date = "Enter a valid treatment date.";
  }
  if (!treatmentStatuses.includes(input.status)) {
    errors.status = "Select a valid session status.";
  }
  if (
    !Number.isFinite(input.session_charge) ||
    input.session_charge < 0 ||
    !/^\d{1,8}(?:\.\d{1,2})?$/.test(String(input.session_charge))
  ) {
    errors.session_charge = "Enter a nonnegative charge with up to 2 decimal places.";
  }
  return errors;
}

export function getPatientTreatmentSessions(
  sessions: readonly TreatmentSession[],
  patientId: Patient["id"],
): TreatmentSession[] {
  return sessions
    .filter((session) => session.patient === patientId)
    .sort((left, right) => right.treatment_date.localeCompare(left.treatment_date));
}

export function nextTreatmentSessionId(sessions: readonly TreatmentSession[]): number {
  return sessions.reduce((highest, session) => Math.max(highest, session.id), 0) + 1;
}
