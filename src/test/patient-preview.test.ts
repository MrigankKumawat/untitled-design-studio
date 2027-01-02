import { describe, expect, it } from "vitest";

import { initialPatients, nextPatientId, searchPatients } from "@/lib/patient-preview";

describe("clinic patient preview", () => {
  it("finds patients by name", () => {
    expect(searchPatients(initialPatients, "Asha Sharma").map((patient) => patient.id)).toEqual([
      "PT-0248",
    ]);
  });

  it("finds patients by mobile number with or without separators", () => {
    expect(searchPatients(initialPatients, "98765-43210").map((patient) => patient.id)).toEqual([
      "PT-0248",
    ]);
  });

  it("returns no matches for an unknown search", () => {
    expect(searchPatients(initialPatients, "555000")).toEqual([]);
  });

  it("creates the next patient ID without colliding with the sample records", () => {
    expect(nextPatientId(initialPatients)).toBe("PT-0249");
  });
});
