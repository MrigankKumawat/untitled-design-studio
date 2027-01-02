import { Link, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  CreditCard,
  MapPin,
  Pencil,
  Phone,
  Stethoscope,
  Users,
  WalletCards,
} from "lucide-react";
import { useState, type FormEvent } from "react";

import { ClinicWorkspaceLayout } from "../components/ClinicWorkspaceLayout";
import { usePatientRecord, usePatients, useUpdatePatient } from "../patient-api";
import type { PatientUpdate } from "../../../lib/api-client";
import { getPatientTreatmentSessions } from "../../treatments/data";
import { TreatmentSessionList } from "../../treatments/components/TreatmentSessionList";
import { useTreatmentMutations, useTreatmentSessions } from "../../treatments/treatment-api";
import { PaymentList } from "../../payments/components/PaymentList";
import { usePatientPaymentSummary, usePatientPayments } from "../../payments/payment-api";

function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount)}`;
}

export function PatientProfilePage() {
  const { patientId } = useParams({ from: "/patients/$patientId" });
  const { patient, isLoading, error, retry } = usePatientRecord(patientId);
  const updatePatient = useUpdatePatient(patientId);
  const { patients } = usePatients();
  const treatmentData = useTreatmentSessions(patient ? [patient.id] : []);
  const { updateStatus, isUpdating } = useTreatmentMutations();
  const paymentData = usePatientPayments(patient ? [patient.id] : []);
  const paymentSummaryData = usePatientPaymentSummary(patient?.id ?? "");
  const [editValues, setEditValues] = useState<PatientUpdate | null>(null);
  const [editErrors, setEditErrors] = useState<
    Partial<Record<"patient_name" | "phone_number", string>>
  >({});
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState(false);
  if (!patient) {
    return (
      <ClinicWorkspaceLayout activeTab="patients">
        <section className="patient-empty-state" role="status">
          <div className="empty-search-icon">
            <Users size={21} aria-hidden="true" />
          </div>
          <h1>
            {isLoading
              ? "Loading patient…"
              : error
                ? "Patient could not be loaded"
                : "Patient not found"}
          </h1>
          {!isLoading && (
            <p>{error instanceof Error ? error.message : "This patient record is unavailable."}</p>
          )}
          {error && (
            <button
              className="action-button action-secondary"
              type="button"
              onClick={() => void retry()}
            >
              Try again
            </button>
          )}
          <Link className="action-button action-primary" to="/patients">
            Back to patients
          </Link>
        </section>
      </ClinicWorkspaceLayout>
    );
  }

  const balance = paymentSummaryData.summary?.outstanding_balance;

  async function savePatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editValues) return;

    const patientName = String(editValues.patient_name ?? "").trim();
    const phoneNumber = String(editValues.phone_number ?? "").trim();
    const nextErrors: typeof editErrors = {};
    if (!patientName) nextErrors.patient_name = "Enter the patient's name.";
    else if (patientName.length > 150)
      nextErrors.patient_name = "Patient name must be 150 characters or fewer.";
    if (!phoneNumber) nextErrors.phone_number = "Enter the patient's phone number.";
    else if (phoneNumber.length > 15)
      nextErrors.phone_number = "Phone number must be 15 characters or fewer.";
    setEditErrors(nextErrors);
    setEditError("");
    setEditSuccess(false);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      await updatePatient.mutateAsync({
        patient_name: patientName,
        phone_number: phoneNumber,
        address: String(editValues.address ?? ""),
      });
      setEditValues(null);
      setEditSuccess(true);
    } catch (saveError) {
      setEditError(
        saveError instanceof Error ? saveError.message : "Patient information could not be saved.",
      );
    }
  }

  return (
    <ClinicWorkspaceLayout activeTab="patients">
      <Link className="back-link" to="/patients">
        <ArrowLeft size={16} aria-hidden="true" /> Back to patients
      </Link>
      <section className="profile-heading" aria-labelledby="patient-profile-title">
        <div className="profile-heading-main">
          <div className="patient-avatar profile-avatar" aria-hidden="true">
            {patient.name
              .split(" ")
              .map((part) => part.charAt(0))
              .join("")}
          </div>
          <div>
            <p className="eyebrow">
              <span className="eyebrow-divider">PATIENT PROFILE</span>
            </p>
            <h1 id="patient-profile-title">{patient.name}</h1>
            <p className="profile-id">{patient.id}</p>
          </div>
        </div>
        <div className="profile-contact">
          <a href={`tel:${patient.mobile.replace(/[^+\d]/g, "")}`}>
            <Phone size={15} aria-hidden="true" /> {patient.mobile}
          </a>
          <span>
            <MapPin size={15} aria-hidden="true" /> {patient.clinic}
          </span>
        </div>
      </section>

      <section className="profile-balance-card" aria-labelledby="balance-title">
        <div className="profile-card-icon">
          <WalletCards size={18} aria-hidden="true" />
        </div>
        <div>
          <p className="profile-section-kicker">ACCOUNT SUMMARY</p>
          <h2 id="balance-title">
            {balance === undefined
              ? "Outstanding balance"
              : balance < 0
                ? "Patient credit"
                : "Outstanding balance"}
          </h2>
          <p className="profile-muted">Completed treatment charges less patient-level payments</p>
        </div>
        {paymentSummaryData.isLoading ? (
          <span className="profile-balance-value" role="status">
            Loading…
          </span>
        ) : paymentSummaryData.error ? (
          <span className="profile-balance-value" role="alert">
            Unavailable
          </span>
        ) : (
          <strong className="profile-balance-value">{formatRupees(Math.abs(balance ?? 0))}</strong>
        )}
        {paymentSummaryData.error && (
          <div className="profile-balance-error" role="alert">
            <span>
              {paymentSummaryData.error instanceof Error
                ? paymentSummaryData.error.message
                : "Account summary could not be loaded."}
            </span>
            <button type="button" onClick={() => void paymentSummaryData.retry()}>
              Retry
            </button>
          </div>
        )}
      </section>

      <section className="profile-info-card" aria-labelledby="contact-title">
        <div className="profile-section-heading">
          <div>
            <p className="profile-section-kicker">PATIENT RECORD</p>
            <h2 id="contact-title">Contact and clinic</h2>
          </div>
          <button
            className="action-button action-secondary patient-edit-button"
            type="button"
            onClick={() => {
              setEditSuccess(false);
              setEditError("");
              setEditValues({
                patient_name: patient.name,
                phone_number: patient.mobile,
                address: patient.address,
              });
            }}
          >
            <Pencil size={14} aria-hidden="true" /> Edit patient
          </button>
        </div>
        {editSuccess && (
          <p className="patient-edit-success" role="status">
            Patient information updated.
          </p>
        )}
        <dl className="profile-details">
          <div>
            <dt>
              <Phone size={14} aria-hidden="true" /> Mobile number
            </dt>
            <dd>
              <a href={`tel:${patient.mobile.replace(/[^+\d]/g, "")}`}>{patient.mobile}</a>
            </dd>
          </div>
          <div>
            <dt>
              <MapPin size={14} aria-hidden="true" /> Address
            </dt>
            <dd>{patient.address.trim() || "No address on file"}</dd>
          </div>
          <div>
            <dt>
              <MapPin size={14} aria-hidden="true" /> Clinic
            </dt>
            <dd>{patient.clinic}</dd>
          </div>
        </dl>
        {editValues && (
          <form
            className="patient-edit-form"
            onSubmit={(event) => void savePatient(event)}
            noValidate
          >
            <div className="form-field">
              <label htmlFor="edit-patient-name">
                Patient name <span aria-hidden="true">*</span>
              </label>
              <input
                id="edit-patient-name"
                autoComplete="name"
                maxLength={150}
                required
                value={editValues.patient_name ?? ""}
                aria-invalid={Boolean(editErrors.patient_name)}
                aria-describedby={editErrors.patient_name ? "edit-patient-name-error" : undefined}
                onChange={(event) => {
                  setEditValues((current) => ({ ...current, patient_name: event.target.value }));
                  setEditErrors((current) => {
                    const next = { ...current };
                    delete next.patient_name;
                    return next;
                  });
                }}
              />
              {editErrors.patient_name && (
                <p className="field-error" id="edit-patient-name-error" role="alert">
                  {editErrors.patient_name}
                </p>
              )}
            </div>
            <div className="form-field">
              <label htmlFor="edit-patient-phone">
                Phone number <span aria-hidden="true">*</span>
              </label>
              <input
                id="edit-patient-phone"
                type="tel"
                autoComplete="tel"
                maxLength={15}
                required
                value={editValues.phone_number ?? ""}
                aria-invalid={Boolean(editErrors.phone_number)}
                aria-describedby={editErrors.phone_number ? "edit-patient-phone-error" : undefined}
                onChange={(event) => {
                  setEditValues((current) => ({ ...current, phone_number: event.target.value }));
                  setEditErrors((current) => {
                    const next = { ...current };
                    delete next.phone_number;
                    return next;
                  });
                }}
              />
              {editErrors.phone_number && (
                <p className="field-error" id="edit-patient-phone-error" role="alert">
                  {editErrors.phone_number}
                </p>
              )}
            </div>
            <div className="form-field">
              <label htmlFor="edit-patient-address">
                Address <span className="optional-label">Optional</span>
              </label>
              <textarea
                id="edit-patient-address"
                autoComplete="street-address"
                rows={3}
                value={editValues.address ?? ""}
                onChange={(event) =>
                  setEditValues((current) => ({ ...current, address: event.target.value }))
                }
              />
            </div>
            <p className="patient-edit-clinic">
              Clinic assignment: {patient.clinic} (cannot be changed)
            </p>
            {editError && (
              <p className="form-error-banner" role="alert">
                {editError}
              </p>
            )}
            <div className="patient-edit-actions">
              <button
                className="action-button action-secondary"
                type="button"
                disabled={updatePatient.isPending}
                onClick={() => {
                  setEditValues(null);
                  setEditErrors({});
                  setEditError("");
                }}
              >
                Cancel
              </button>
              <button
                className="action-button action-primary"
                type="submit"
                disabled={updatePatient.isPending}
              >
                {updatePatient.isPending ? "Saving patient…" : "Save changes"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="profile-history-card" aria-labelledby="treatment-history-title">
        <div className="profile-section-heading">
          <div>
            <p className="profile-section-kicker">CARE RECORD</p>
            <h2 id="treatment-history-title">Treatment history</h2>
          </div>
          <Stethoscope size={18} aria-hidden="true" />
        </div>
        <Link className="action-button action-secondary treatment-add-link" to="/treatments/new">
          <Stethoscope size={15} aria-hidden="true" /> Add treatment session
        </Link>
        {treatmentData.isLoading && (
          <p className="profile-muted" role="status">
            Loading treatment sessions…
          </p>
        )}
        {treatmentData.error && (
          <div className="form-error-banner" role="alert">
            <p>
              {treatmentData.error instanceof Error
                ? treatmentData.error.message
                : "Treatment sessions could not be loaded."}
            </p>
            <button
              className="action-button action-secondary"
              type="button"
              onClick={() => void treatmentData.retry()}
            >
              Try again
            </button>
          </div>
        )}
        {!treatmentData.isLoading && !treatmentData.error && (
          <TreatmentSessionList
            sessions={getPatientTreatmentSessions(treatmentData.sessions, patient.id)}
            patients={patients}
            onStatusChange={updateStatus}
            isUpdating={isUpdating}
            emptyTitle="No treatment sessions yet"
            emptyMessage="Sessions recorded for this patient will appear here."
          />
        )}
      </section>

      <section className="profile-history-card" aria-labelledby="payment-history-title">
        <div className="profile-section-heading">
          <div>
            <p className="profile-section-kicker">ACCOUNT RECORD</p>
            <h2 id="payment-history-title">Payment history</h2>
          </div>
          <CreditCard size={18} aria-hidden="true" />
        </div>
        {!paymentSummaryData.isLoading && !paymentSummaryData.error && (
          <p className="profile-muted payment-total-paid">
            Total recorded payments:{" "}
            <strong>{formatRupees(paymentSummaryData.summary?.total_paid ?? 0)}</strong>
          </p>
        )}
        <Link className="action-button action-secondary treatment-add-link" to="/payments/new">
          <CreditCard size={15} aria-hidden="true" /> Record payment
        </Link>
        {paymentData.isLoading && (
          <p className="profile-muted" role="status">
            Loading payment history…
          </p>
        )}
        {paymentData.error && (
          <div className="form-error-banner" role="alert">
            <p>
              {paymentData.error instanceof Error
                ? paymentData.error.message
                : "Payment history could not be loaded."}
            </p>
            <button
              className="action-button action-secondary"
              type="button"
              onClick={() => void paymentData.retry()}
            >
              Try again
            </button>
          </div>
        )}
        {!paymentData.isLoading && !paymentData.error && (
          <PaymentList
            payments={paymentData.payments}
            patients={patients}
            emptyTitle="No payment transactions yet"
            emptyMessage="Payments recorded for this patient will appear here."
          />
        )}
      </section>
      <p className="profile-source-note">
        <span className="profile-source-note-dot" aria-hidden="true" /> Patient details, treatment
        history, payment history, and account summary are loaded from the API.
      </p>
    </ClinicWorkspaceLayout>
  );
}
