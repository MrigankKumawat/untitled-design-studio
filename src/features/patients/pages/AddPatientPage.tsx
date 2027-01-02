import { useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Users, WalletCards } from "lucide-react";

import { ApiError } from "../../../lib/api-client";
import { ClinicWorkspaceLayout } from "../components/ClinicWorkspaceLayout";
import { normalizeMobile, type Patient } from "../data";
import { usePatients } from "../patient-api";

type FieldErrors = Partial<Record<"fullName" | "mobile" | "address", string>>;

export function AddPatientPage() {
  const {
    clinics,
    addPatient,
    clinicsLoading: isLoadingClinics,
    clinicError: loadError,
    retry,
  } = usePatients();
  const [errors, setErrors] = useState<FieldErrors & { clinicId?: string }>({});
  const [apiError, setApiError] = useState("");
  const [savedPatient, setSavedPatient] = useState<Patient | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitting = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || savedPatient) return;
    submitting.current = true;

    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const mobile = String(form.get("mobile") ?? "").trim();
    const address = String(form.get("address") ?? "").trim();
    const clinicId = Number(form.get("clinicId"));
    const nextErrors: FieldErrors & { clinicId?: string } = {};

    if (!fullName) nextErrors.fullName = "Enter the patient's name.";
    const digits = normalizeMobile(mobile);
    if (!mobile || digits.length < 7 || digits.length > 15)
      nextErrors.mobile = "Enter a valid mobile number with 7 to 15 digits.";
    if (!Number.isInteger(clinicId) || !clinics.some((clinic) => clinic.id === clinicId))
      nextErrors.clinicId = "Select a clinic.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      submitting.current = false;
      return;
    }

    setIsSubmitting(true);
    setApiError("");
    try {
      const patient = await addPatient({ name: fullName, mobile, address, clinicId });
      setSavedPatient(patient);
    } catch (error) {
      if (error instanceof ApiError && error.body && typeof error.body === "object") {
        const firstError = (key: string) => {
          const value = error.body?.[key];
          return Array.isArray(value) && typeof value[0] === "string" ? value[0] : undefined;
        };
        const fullNameError = firstError("patient_name");
        const mobileError = firstError("phone_number");
        const addressError = firstError("address");
        const clinicError = firstError("clinic");
        const fieldErrors = {
          ...(fullNameError ? { fullName: fullNameError } : {}),
          ...(mobileError ? { mobile: mobileError } : {}),
          ...(addressError ? { address: addressError } : {}),
          ...(clinicError ? { clinicId: clinicError } : {}),
        };
        setErrors(fieldErrors);
        setApiError(Object.keys(fieldErrors).length === 0 ? error.message : "");
      } else {
        setApiError(error instanceof Error ? error.message : "Patient could not be saved.");
      }
    } finally {
      setIsSubmitting(false);
      submitting.current = false;
    }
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
            <strong>{savedPatient.name}</strong> was added to {savedPatient.clinic}.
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
              maxLength={150}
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
              maxLength={15}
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
            <label htmlFor="patient-clinic">
              Clinic <span>*</span>
            </label>
            <select
              id="patient-clinic"
              name="clinicId"
              required
              defaultValue=""
              disabled={isLoadingClinics || clinics.length === 0}
              aria-invalid={Boolean(errors.clinicId)}
              aria-describedby={errors.clinicId ? "patient-clinic-error" : undefined}
            >
              <option value="">{isLoadingClinics ? "Loading clinics…" : "Select a clinic"}</option>
              {clinics.map((clinic) => (
                <option key={clinic.id} value={clinic.id}>
                  {clinic.clinic_name}
                </option>
              ))}
            </select>
            {errors.clinicId && (
              <p className="field-error" id="patient-clinic-error" role="alert">
                {errors.clinicId}
              </p>
            )}
            {loadError && (
              <p className="field-error" role="alert">
                {loadError instanceof Error ? loadError.message : "Clinics could not be loaded."}{" "}
                <button
                  type="button"
                  className="patient-secondary-link"
                  onClick={() => void retry()}
                >
                  Retry
                </button>
              </p>
            )}
            {!isLoadingClinics && !loadError && clinics.length === 0 && (
              <p className="field-error" role="alert">
                No clinics are available. Try again later.
              </p>
            )}
          </div>
          {apiError && (
            <p className="form-error-banner" role="alert">
              {apiError}
            </p>
          )}
          <div className="form-note">
            <WalletCards size={16} aria-hidden="true" />
            <p>The patient record will be saved to the selected clinic.</p>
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
