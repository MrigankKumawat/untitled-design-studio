import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, CreditCard } from "lucide-react";
import { useState, type FormEvent } from "react";

import { ClinicWorkspaceLayout } from "../../patients/components/ClinicWorkspaceLayout";
import { usePatients } from "../../patients/patient-api";
import { validatePayment } from "../data";
import { usePaymentMutations } from "../payment-api";
import type { NewPayment, PaymentErrors, PaymentMethod } from "../types";

function today(): string {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function RecordPaymentPage() {
  const navigate = useNavigate();
  const patientData = usePatients();
  const { patients } = patientData;
  const { createPayment, isCreating } = usePaymentMutations();
  const [form, setForm] = useState<NewPayment>({
    patient: "",
    amount: Number.NaN,
    payment_date: today(),
    payment_method: "cash",
    transaction_reference: "",
    notes: "",
  });
  const [errors, setErrors] = useState<PaymentErrors>({});
  const [failure, setFailure] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure("");
    const nextErrors = validatePayment(form, patients);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      await createPayment(form);
    } catch (error) {
      setFailure(
        error instanceof Error
          ? error.message
          : "The payment could not be saved. Review the patient and payment details, then try again.",
      );
      return;
    }
    setSuccess(true);
  }

  function update<K extends keyof NewPayment>(key: K, value: NewPayment[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  return (
    <ClinicWorkspaceLayout activeTab="payments">
      <Link className="back-link" to="/payments">
        <ArrowLeft size={16} aria-hidden="true" /> Back to payments
      </Link>
      <section className="page-intro add-page-intro">
        <p className="eyebrow">PATIENT ACCOUNT</p>
        <h1 className="workspace-title">Record payment</h1>
        <p>Record a patient-level payment. It will not be assigned to a treatment session.</p>
      </section>

      {success ? (
        <section className="patient-form-success" role="status">
          <div className="success-icon">
            <Check size={15} aria-hidden="true" />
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
          <h2>Payment recorded</h2>
          <p>
            The transaction is now included in the payment list and the patient account balance.
          </p>
          <div className="form-success-actions">
            <Link
              className="action-button action-primary"
              to="/patients/$patientId"
              params={{ patientId: form.patient }}
            >
              View patient profile
            </Link>
            <Link className="action-button action-secondary" to="/payments">
              View payments
            </Link>
          </div>
        </section>
      ) : (
        <form className="patient-form payment-form" onSubmit={submit} noValidate>
          <div className="form-section-title">
            <span className="form-section-icon">
              <CreditCard size={17} aria-hidden="true" />
            </span>
            <div>
              <h2>Payment details</h2>
              <p>Payment fields supported by the clinic record.</p>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="payment-patient">
              Patient <span aria-hidden="true">*</span>
            </label>
            <select
              id="payment-patient"
              value={form.patient}
              aria-invalid={Boolean(errors.patient)}
              aria-describedby={errors.patient ? "payment-patient-error" : undefined}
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
              <p className="field-error" id="payment-patient-error">
                {errors.patient}
              </p>
            )}
          </div>

          <div className="payment-form-grid">
            <div className="form-field">
              <label htmlFor="payment-amount">
                Amount <span aria-hidden="true">*</span>
              </label>
              <input
                id="payment-amount"
                type="number"
                min="0.01"
                max="99999999.99"
                step="0.01"
                inputMode="decimal"
                value={Number.isFinite(form.amount) ? form.amount : ""}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? "payment-amount-error" : "payment-amount-hint"}
                onChange={(event) =>
                  update(
                    "amount",
                    event.target.value === "" ? Number.NaN : Number(event.target.value),
                  )
                }
              />
              <p className="field-hint" id="payment-amount-hint">
                Must be greater than ₹0.
              </p>
              {errors.amount && (
                <p className="field-error" id="payment-amount-error">
                  {errors.amount}
                </p>
              )}
            </div>
            <div className="form-field">
              <label htmlFor="payment-date">
                Payment date <span aria-hidden="true">*</span>
              </label>
              <input
                id="payment-date"
                type="date"
                value={form.payment_date}
                aria-invalid={Boolean(errors.payment_date)}
                aria-describedby={errors.payment_date ? "payment-date-error" : undefined}
                onChange={(event) => update("payment_date", event.target.value)}
              />
              {errors.payment_date && (
                <p className="field-error" id="payment-date-error">
                  {errors.payment_date}
                </p>
              )}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="payment-method">
              Payment method <span aria-hidden="true">*</span>
            </label>
            <select
              id="payment-method"
              value={form.payment_method}
              aria-invalid={Boolean(errors.payment_method)}
              aria-describedby={errors.payment_method ? "payment-method-error" : undefined}
              onChange={(event) => update("payment_method", event.target.value as PaymentMethod)}
            >
              <option value="cash">Cash</option>
              <option value="online">Online</option>
            </select>
            {errors.payment_method && (
              <p className="field-error" id="payment-method-error">
                {errors.payment_method}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="payment-reference">
              Transaction reference <span className="optional-label">Optional</span>
            </label>
            <input
              id="payment-reference"
              type="text"
              maxLength={150}
              value={form.transaction_reference}
              aria-invalid={Boolean(errors.transaction_reference)}
              aria-describedby={
                errors.transaction_reference ? "payment-reference-error" : undefined
              }
              onChange={(event) => update("transaction_reference", event.target.value)}
              placeholder="Enter a reference if available"
            />
            {errors.transaction_reference && (
              <p className="field-error" id="payment-reference-error">
                {errors.transaction_reference}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="payment-notes">
              Notes <span className="optional-label">Optional</span>
            </label>
            <textarea
              id="payment-notes"
              value={form.notes}
              onChange={(event) => update("notes", event.target.value)}
              placeholder="Add a note about this transaction"
            />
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
            {isCreating ? "Saving payment…" : "Record payment"}
          </button>
          <button
            className="cancel-button"
            type="button"
            onClick={() => void navigate({ to: "/payments" })}
          >
            Cancel
          </button>
        </form>
      )}
    </ClinicWorkspaceLayout>
  );
}
