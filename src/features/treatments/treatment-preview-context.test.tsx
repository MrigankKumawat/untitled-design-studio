import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PatientPreviewProvider } from "../patients/patient-preview-context";
import { TreatmentPreviewProvider } from "./treatment-preview-context";
import { useTreatments } from "./use-treatments";

function TreatmentStoreHarness() {
  const { sessions, addTreatmentSession } = useTreatments();
  return (
    <div>
      <output aria-label="Session count">{sessions.length}</output>
      <button
        type="button"
        onClick={() =>
          addTreatmentSession({
            patient: "PT-0108",
            treatment_date: "2026-06-21",
            description: "Mobility exercise",
            status: "scheduled",
            session_charge: 350,
          })
        }
      >
        Add valid session
      </button>
      <button
        type="button"
        onClick={() =>
          addTreatmentSession({
            patient: "PT-9999",
            treatment_date: "2026-06-21",
            description: "",
            status: "scheduled",
            session_charge: 0,
          })
        }
      >
        Add invalid patient session
      </button>
    </div>
  );
}

describe("treatment preview store", () => {
  it("adds a valid session and rejects a patient that does not exist", () => {
    render(
      <PatientPreviewProvider>
        <TreatmentPreviewProvider>
          <TreatmentStoreHarness />
        </TreatmentPreviewProvider>
      </PatientPreviewProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Add valid session" }));
    expect(screen.getByLabelText("Session count")).toHaveTextContent("4");
    fireEvent.click(screen.getByRole("button", { name: "Add invalid patient session" }));
    expect(screen.getByLabelText("Session count")).toHaveTextContent("4");
  });
});
