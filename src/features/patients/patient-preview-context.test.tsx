import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PatientPreviewProvider } from "./patient-preview-context";
import { usePatientPreview } from "./use-patient-preview";

function PatientStoreHarness() {
  const { patients, addPatient } = usePatientPreview();
  return (
    <div>
      <output aria-label="Patient count">{patients.length}</output>
      <button
        type="button"
        onClick={() => addPatient({ name: "Sam Example", mobile: "98765 00001", address: "" })}
      >
        Add demo patient
      </button>
      <output aria-label="Last patient clinic">{patients[0]?.clinic}</output>
    </div>
  );
}

describe("patient preview store", () => {
  it("adds a patient once and assigns the configured demo clinic", () => {
    render(
      <PatientPreviewProvider>
        <PatientStoreHarness />
      </PatientPreviewProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Add demo patient" }));
    fireEvent.click(screen.getByRole("button", { name: "Add demo patient" }));

    expect(screen.getByLabelText("Patient count")).toHaveTextContent("4");
    expect(screen.getByLabelText("Last patient clinic")).toHaveTextContent("Andheri clinic");
  });
});
