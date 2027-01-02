import { Link } from "@tanstack/react-router";
import { CreditCard, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { ClinicWorkspaceLayout } from "../../patients/components/ClinicWorkspaceLayout";
import { usePatients } from "../../patients/patient-api";
import { PaymentList } from "../components/PaymentList";
import { usePatientPayments } from "../payment-api";
import type { PaymentMethod } from "../types";

const filters: Array<{ value: "all" | PaymentMethod; label: string }> = [
  { value: "all", label: "All methods" },
  { value: "cash", label: "Cash" },
  { value: "online", label: "Online" },
];

export function PaymentListPage() {
  const patientData = usePatients();
  const patients = patientData.patients;
  const paymentData = usePatientPayments(patients.map((patient) => patient.id));
  const payments = paymentData.payments;
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState<(typeof filters)[number]["value"]>("all");
  const visiblePayments = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return [...payments]
      .sort(
        (left, right) => right.payment_date.localeCompare(left.payment_date) || right.id - left.id,
      )
      .filter((payment) => method === "all" || payment.payment_method === method)
      .filter((payment) => {
        if (!normalized) return true;
        const patient = patients.find((item) => item.id === payment.patient);
        return `${patient?.name ?? ""} ${patient?.id ?? ""} ${payment.transaction_reference} ${payment.notes}`
          .toLocaleLowerCase()
          .includes(normalized);
      });
  }, [method, patients, payments, query]);

  return (
    <ClinicWorkspaceLayout activeTab="payments">
      <section className="page-intro payment-page-intro">
        <div className="page-title-row">
          <div>
            <p className="eyebrow">CLINIC WORKSPACE</p>
            <h1 className="workspace-title">Payments</h1>
            <p>Review patient-level payment transactions.</p>
          </div>
          <Link className="round-add-button" to="/payments/new" aria-label="Record payment">
            <Plus size={20} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <label className="search-box payment-search">
        <Search size={17} aria-hidden="true" />
        <span className="sr-only">Search patient or transaction details</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search patient or reference"
        />
      </label>
      <div className="payment-filters" aria-label="Filter payments by method">
        {filters.map((item) => (
          <button
            className={
              method === item.value ? "payment-filter payment-filter-active" : "payment-filter"
            }
            key={item.value}
            type="button"
            aria-pressed={method === item.value}
            onClick={() => setMethod(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="list-heading payment-list-heading">
        <div>
          <h2>Transactions</h2>
          <p>
            {visiblePayments.length} {visiblePayments.length === 1 ? "payment" : "payments"}
          </p>
        </div>
      </div>
      {(patientData.isLoading || paymentData.isLoading) && (
        <p className="profile-muted" role="status">
          Loading payments…
        </p>
      )}
      {(patientData.error || paymentData.error) && (
        <div className="form-error-banner" role="alert">
          <p>
            {(patientData.error ?? paymentData.error) instanceof Error
              ? (patientData.error ?? paymentData.error)?.message
              : "Payments could not be loaded."}
          </p>
          <button
            className="action-button action-secondary"
            type="button"
            onClick={() => {
              void patientData.retry();
              void paymentData.retry();
            }}
          >
            Try again
          </button>
        </div>
      )}
      {patientData.isLoading ||
      paymentData.isLoading ||
      patientData.error ||
      paymentData.error ? null : payments.length > 0 && visiblePayments.length === 0 ? (
        <div className="payment-empty-state" role="status">
          <div className="profile-empty-icon">
            <CreditCard size={18} aria-hidden="true" />
          </div>
          <h3>No matching payments</h3>
          <p>Try another patient, reference, note, or payment method.</p>
        </div>
      ) : (
        <PaymentList
          payments={visiblePayments}
          patients={patients}
          emptyTitle="No payments recorded yet"
          emptyMessage="Patient payment transactions will appear here after they are recorded."
        />
      )}
      <p className="payment-disclaimer">
        Payments are recorded at patient level and are not allocated to individual sessions.
      </p>
    </ClinicWorkspaceLayout>
  );
}
