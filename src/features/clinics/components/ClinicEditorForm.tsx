import { useState, type FormEvent } from "react";
import type { NewClinicRecord } from "../../../lib/api-client";

export type ClinicFormValues = NewClinicRecord;

export function ClinicEditorForm({
  initialValues = { clinic_name: "", contact_number: "", address: "", assigned_staff: "" },
  submitLabel,
  onSave,
  onCancel,
}: {
  initialValues?: ClinicFormValues;
  submitLabel: string;
  onSave: (values: ClinicFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<ClinicFormValues>(initialValues);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function update(field: keyof ClinicFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clinicName = values.clinic_name.trim();
    const contactNumber = values.contact_number.trim();
    if (!clinicName) return setError("Enter a clinic name.");
    if (!contactNumber) return setError("Enter a contact number.");
    if (clinicName.length > 150) return setError("Clinic name must be 150 characters or fewer.");
    if (contactNumber.length > 15)
      return setError("Contact number must be 15 characters or fewer.");
    if ((values.assigned_staff ?? "").length > 255)
      return setError("Assigned staff must be 255 characters or fewer.");

    setError("");
    setIsSaving(true);
    try {
      await onSave({
        clinic_name: clinicName,
        contact_number: contactNumber,
        address: values.address ?? "",
        assigned_staff: values.assigned_staff ?? "",
      });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Clinic could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="admin-clinic-editor" noValidate onSubmit={(event) => void submit(event)}>
      <div className="admin-clinic-editor-grid">
        <label className="admin-filter-label">
          Clinic name
          <input
            aria-label="Clinic name"
            autoComplete="organization"
            maxLength={150}
            required
            value={values.clinic_name}
            onChange={(event) => update("clinic_name", event.target.value)}
          />
        </label>
        <label className="admin-filter-label">
          Contact number
          <input
            aria-label="Contact number"
            autoComplete="tel"
            maxLength={15}
            required
            value={values.contact_number}
            onChange={(event) => update("contact_number", event.target.value)}
          />
        </label>
        <label className="admin-filter-label admin-clinic-editor-wide">
          Address
          <textarea
            aria-label="Address"
            rows={3}
            value={values.address ?? ""}
            onChange={(event) => update("address", event.target.value)}
          />
        </label>
        <label className="admin-filter-label">
          Assigned staff
          <input
            aria-label="Assigned staff"
            maxLength={255}
            value={values.assigned_staff ?? ""}
            onChange={(event) => update("assigned_staff", event.target.value)}
          />
        </label>
      </div>
      {error && (
        <p className="admin-form-error" role="alert">
          {error}
        </p>
      )}
      <div className="admin-clinic-editor-actions">
        <button
          className="admin-secondary-button"
          type="button"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancel
        </button>
        <button className="admin-primary-button" type="submit" disabled={isSaving}>
          {isSaving ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
