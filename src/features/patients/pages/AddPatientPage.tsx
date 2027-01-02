import { useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, MapPin, Users, WalletCards } from "lucide-react";

import { ClinicWorkspaceLayout } from "../components/ClinicWorkspaceLayout";
import { DEMO_CLINIC, normalizeMobile, type Patient } from "../data";
import { usePatientPreview } from "../use-patient-preview";

type FieldErrors = Partial<Record<"fullName" | "mobile" | "address", string>>;

export function AddPatientPage() {
  const { patients, addPatient } = usePatientPreview();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [savedPatient, setSavedPatient] = useState<Patient | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitting = useRef(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || savedPatient) return;
    submitting.current = true;

    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const mobile = String(form.get("mobile") ?? "").trim();
    const address = String(form.get("address") ?? "").trim();
    const nextErrors: FieldErrors = {};

    if (!fullName) nextErrors.fullName = "Enter the patient's name.";
    const digits = normalizeMobile(mobile);
    if (!mobile || digits.length < 7 || digits.length > 15)
      nextErrors.mobile = "Enter a valid mobile number with 7 to 15 digits.";
    else if (patients.some((patient) => normalizeMobile(patient.mobile) === digits))
      nextErrors.mobile = "A patient with this mobile number is already in this preview.";
    if (address.length > 300) nextErrors.address = "Address must be 300 characters or fewer.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      submitting.current = false;
      return;
    }

    setIsSubmitting(true);
    const patient = addPatient({ name: fullName, mobile, address });
    setSavedPatient(patient);
    setIsSubmitting(false);
    submitting.current = false;
  }

  return (
    <ClinicWorkspaceLayout activeTab="patients">
      <Link className="back-link" to="/patients">
        <ArrowLeft size={16} aria-hidden="true" /> Back to patients
      </Link>
      <section className="page-intro add-page-intro" aria-labelledby="add-patient-title">
        <p className="eyebrow">
          <Users size={13} aria-hidden="true" /> PATIENTS <span className="eyebrow-divider">·</span>{" "}
          NEW RECORD
        </p>
        <h1 id="add-patient-title">Add patient</h1>
        <p>Create a patient record for your clinic.</p>
      </section>

      {savedPatient ? (
        <section className="patient-form-success" role="status">
          <div className="success-icon">
            <Check size={17} aria-hidden="true" />
          </div>
          <h2>Patient added</h2>
          <p>
            <strong>{savedPatient.name}</strong> was added to the {DEMO_CLINIC} preview.
          </p>
          <Link
            className="action-button action-primary"
            to="/patients/$patientId"
            params={{ patientId: savedPatient.id }}
          >
            View patient profile <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link className="patient-secondary-link" to="/patients">
            Return to patient list
          </Link>
        </section>
      ) : (
        <form className="patient-form" onSubmit={handleSubmit} noValidate>
          <div className="form-section-title">
            <div className="form-section-icon">
              <Users size={16} aria-hidden="true" />
            </div>
            <div>
              <h2>Patient information</h2>
              <p>Fields marked with * are required</p>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="full-name">
              Full name <span>*</span>
            </label>
            <input
              autoComplete="name"
              id="full-name"
              maxLength={100}
              name="fullName"
              placeholder="Enter patient name"
              required
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? "full-name-error" : undefined}
            />
            {errors.fullName && (
              <p className="field-error" id="full-name-error" role="alert">
                {errors.fullName}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="mobile-number">
              Mobile number <span>*</span>
            </label>
            <input
              autoComplete="tel"
              id="mobile-number"
              inputMode="tel"
              maxLength={20}
              name="mobile"
              placeholder="+91 98765 43210"
              required
              type="tel"
              aria-invalid={Boolean(errors.mobile)}
              aria-describedby={errors.mobile ? "mobile-number-error" : "mobile-number-hint"}
            />
            <p
              className={errors.mobile ? "field-error" : "field-hint"}
              id={errors.mobile ? "mobile-number-error" : "mobile-number-hint"}
              role={errors.mobile ? "alert" : undefined}
            >
              {errors.mobile ?? "Use the number the patient can be reached on."}
            </p>
          </div>

          <div className="form-field">
            <label htmlFor="patient-address">
              Address <span className="optional-label">Optional</span>
            </label>
            <textarea
              autoComplete="street-address"
              id="patient-address"
              maxLength={300}
              name="address"
              placeholder="Enter patient address"
              rows={3}
              aria-invalid={Boolean(errors.address)}
              aria-describedby={errors.address ? "patient-address-error" : undefined}
            />
            {errors.address && (
              <p className="field-error" id="patient-address-error" role="alert">
                {errors.address}
              </p>
            )}
          </div>

          <div className="form-field clinic-field">
            <span className="field-label">Assigned clinic</span>
            <div className="clinic-assignment">
              <span className="clinic-assignment-icon">
                <MapPin size={16} aria-hidden="true" />
              </span>
              <span>
                <strong>{DEMO_CLINIC}</strong>
                <small>Assigned to this clinic device</small>
              </span>
              <Check className="clinic-assignment-check" size={17} aria-hidden="true" />
            </div>
          </div>
          <div className="form-note">
            <WalletCards size={16} aria-hidden="true" />
            <p>
              This preview adds the record to the current session only. It is not sent to a clinic
              system.
            </p>
          </div>
          <button
            className="action-button action-primary save-patient-button"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving…" : "Save patient"}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
          <Link className="cancel-button" to="/patients">
            Cancel
          </Link>
        </form>
      )}
    </ClinicWorkspaceLayout>
  );
}
