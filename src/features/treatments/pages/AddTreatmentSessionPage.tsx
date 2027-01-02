import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Check, Stethoscope } from "lucide-react";
import { useState, type FormEvent } from "react";

import { ClinicWorkspaceLayout } from "../../patients/components/ClinicWorkspaceLayout";
import { usePatients } from "../../patients/patient-api";
import { validateTreatmentSession } from "../data";
import { useTreatmentMutations } from "../treatment-api";
import type { NewTreatmentSession, TreatmentSessionErrors, TreatmentStatus } from "../types";

const today = () => {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};

export function AddTreatmentSessionPage() {
  const navigate = useNavigate();
  const patientData = usePatients();
  const { patients } = patientData;
  const { createSession, isCreating } = useTreatmentMutations();
  const [form, setForm] = useState<NewTreatmentSession>({
    patient: "",
    treatment_date: today(),
    description: "",
    status: "scheduled",
    session_charge: 0,
  });
  const [errors, setErrors] = useState<TreatmentSessionErrors>({});
  const [failure, setFailure] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure("");
    const nextErrors = validateTreatmentSession(form, patients);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      await createSession(form);
    } catch (error) {
      setFailure(
        error instanceof Error
          ? error.message
          : "The session could not be saved. Confirm the patient and session details, then try again.",
      );
      return;
    }
    setSuccess(true);
  }

  function update<K extends keyof NewTreatmentSession>(key: K, value: NewTreatmentSession[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  return (
    <ClinicWorkspaceLayout activeTab="treatments">
      <Link className="back-link" to="/treatments">
        <ArrowLeft size={16} aria-hidden="true" /> Back to sessions
      </Link>
      <section className="page-intro add-page-intro">
        <p className="eyebrow">SESSION RECORD</p>
        <h1 className="workspace-title">Add treatment session</h1>
        <p>Record a session for an existing patient.</p>
      </section>

      {success ? (
        <section className="patient-form-success" role="status">
          <div className="success-icon">
            <Check size={15} aria-hidden="true" />
          </div>
          <h2>Session added</h2>
          <p>The treatment session is now available in the session list and patient profile.</p>
          <div className="form-success-actions">
            <Link
              className="action-button action-primary"
              to="/patients/$patientId"
              params={{ patientId: form.patient }}
            >
              View patient profile
            </Link>
            <Link className="action-button action-secondary" to="/treatments">
              View sessions
            </Link>
          </div>
        </section>
      ) : (
        <form className="patient-form treatment-form" onSubmit={submit} noValidate>
          <div className="form-section-title">
            <span className="form-section-icon">
              <Stethoscope size={17} aria-hidden="true" />
            </span>
            <div>
              <h2>Session details</h2>
              <p>Fields match the clinic treatment session record.</p>
            </div>
          </div>

          {patientData.isLoading && (
            <p className="profile-muted" role="status">
              Loading patients…
            </p>
          )}
          {patientData.error && (
            <div className="form-error-banner" role="alert">
              <p>
                {patientData.error instanceof Error
                  ? patientData.error.message
                  : "Patients could not be loaded."}
              </p>
              <button
                className="action-button action-secondary"
                type="button"
                onClick={() => void patientData.retry()}
              >
                Try again
              </button>
            </div>
          )}

          <div className="form-field">
            <label htmlFor="treatment-patient">
              Patient <span aria-hidden="true">*</span>
            </label>
            <select
              id="treatment-patient"
              value={form.patient}
              aria-invalid={Boolean(errors.patient)}
              aria-describedby={errors.patient ? "treatment-patient-error" : undefined}
              onChange={(event) => update("patient", event.target.value)}
            >
              <option value="">Select a patient</option>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.name} · {patient.id}
                </option>
              ))}
            </select>
            {errors.patient && (
              <p className="field-error" id="treatment-patient-error">
                {errors.patient}
              </p>
            )}
          </div>

          <div className="treatment-form-grid">
            <div className="form-field">
              <label htmlFor="treatment-date">
                Session date <span aria-hidden="true">*</span>
              </label>
              <div className="treatment-date-input">
                <CalendarDays size={15} aria-hidden="true" />
                <input
                  id="treatment-date"
                  type="date"
                  value={form.treatment_date}
                  aria-invalid={Boolean(errors.treatment_date)}
                  aria-describedby={errors.treatment_date ? "treatment-date-error" : undefined}
                  onChange={(event) => update("treatment_date", event.target.value)}
                />
              </div>
              {errors.treatment_date && (
                <p className="field-error" id="treatment-date-error">
                  {errors.treatment_date}
                </p>
              )}
            </div>
            <div className="form-field">
              <label htmlFor="treatment-status">
                Status <span className="optional-label">Defaults to Scheduled</span>
              </label>
              <select
                id="treatment-status"
                value={form.status}
                aria-invalid={Boolean(errors.status)}
                aria-describedby={errors.status ? "treatment-status-error" : undefined}
                onChange={(event) => update("status", event.target.value as TreatmentStatus)}
              >
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              {errors.status && (
                <p className="field-error" id="treatment-status-error">
                  {errors.status}
                </p>
              )}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="treatment-description">
              Treatment information <span className="optional-label">Optional</span>
            </label>
            <textarea
              id="treatment-description"
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              placeholder="Add a brief session description"
            />
          </div>

          <div className="form-field">
            <label htmlFor="treatment-charge">
              Session charge <span className="optional-label">Defaults to ₹0</span>
            </label>
            <input
              id="treatment-charge"
              type="number"
              min="0"
              max="99999999.99"
              step="0.01"
              inputMode="decimal"
              value={form.session_charge}
              aria-invalid={Boolean(errors.session_charge)}
              aria-describedby={
                errors.session_charge ? "treatment-charge-error" : "treatment-charge-hint"
              }
              onChange={(event) =>
                update("session_charge", event.target.value === "" ? 0 : Number(event.target.value))
              }
            />
            <p className="field-hint" id="treatment-charge-hint">
              Enter a nonnegative amount in rupees.
            </p>
            {errors.session_charge && (
              <p className="field-error" id="treatment-charge-error">
                {errors.session_charge}
              </p>
            )}
          </div>
          {failure && (
            <p className="form-error-banner" role="alert">
              {failure}
            </p>
          )}
          <button
            className="action-button action-primary save-patient-button"
            type="submit"
            disabled={isCreating || patientData.isLoading || Boolean(patientData.error)}
          >
            {isCreating ? "Saving session…" : "Add session"}
          </button>
          <button
            className="cancel-button"
            type="button"
            onClick={() => void navigate({ to: "/treatments" })}
          >
            Cancel
          </button>
        </form>
      )}
    </ClinicWorkspaceLayout>
  );
}
