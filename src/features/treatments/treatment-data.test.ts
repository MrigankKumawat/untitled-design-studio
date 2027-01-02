import { describe, expect, it } from "vitest";

import { initialPatients } from "../patients/data";
import { getPatientTreatmentSessions, validateTreatmentSession } from "./data";
import { initialTreatmentSessions } from "./data";
import type { NewTreatmentSession } from "./types";

const validInput: NewTreatmentSession = {
  patient: "PT-0248",
  treatment_date: "2026-06-21",
  description: "Exercise therapy",
  status: "scheduled",
  session_charge: 500,
};

describe("treatment session data", () => {
  it("accepts a valid backend-shaped session for an existing patient", () => {
    expect(validateTreatmentSession(validInput, initialPatients)).toEqual({});
  });

  it("rejects missing required values and nonexistent patients", () => {
    const errors = validateTreatmentSession(
      { ...validInput, patient: "PT-9999", treatment_date: "2026-02-30", session_charge: -1 },
      initialPatients,
    );
    expect(errors.patient).toBeTruthy();
    expect(errors.treatment_date).toBeTruthy();
    expect(errors.session_charge).toBeTruthy();
  });

  it("returns only the selected patient's sessions, newest first", () => {
    expect(
      getPatientTreatmentSessions(initialTreatmentSessions, "PT-0248").map((item) => item.id),
    ).toEqual([2, 1]);
    expect(getPatientTreatmentSessions(initialTreatmentSessions, "PT-0108")).toEqual([]);
  });
});
