import { Link } from "@tanstack/react-router";
import { CalendarDays, CreditCard } from "lucide-react";

import type { Patient } from "../../patients/data";
import type { Payment } from "../types";

function formatDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount)}`;
}

export function PaymentList({
  payments,
  patients,
  emptyTitle = "No payments recorded yet",
  emptyMessage = "Patient payment transactions will appear here.",
}: {
  payments: readonly Payment[];
  patients: readonly Patient[];
  emptyTitle?: string;
  emptyMessage?: string;
}) {
  if (payments.length === 0) {
    return (
      <div className="payment-empty-state" role="status">
        <div className="profile-empty-icon">
          <CreditCard size={18} aria-hidden="true" />
        </div>
        <h3>{emptyTitle}</h3>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <ul className="payment-list">
      {payments.map((payment) => {
        const patient = patients.find((item) => item.id === payment.patient);
        return (
          <li className="payment-record-card" key={payment.id}>
            <div className="payment-record-main">
              <div className="payment-record-icon">
                <CreditCard size={16} aria-hidden="true" />
              </div>
              <div className="payment-record-copy">
                <h3>{patient?.name ?? "Unknown patient"}</h3>
                {patient && (
                  <Link to="/patients/$patientId" params={{ patientId: patient.id }}>
                    {patient.id}
                  </Link>
                )}
                <p>
                  <CalendarDays size={13} aria-hidden="true" /> {formatDate(payment.payment_date)}
                </p>
                {payment.transaction_reference && (
                  <p className="payment-reference">Reference: {payment.transaction_reference}</p>
                )}
                {payment.notes && <p className="payment-notes">{payment.notes}</p>}
              </div>
            </div>
            <div className="payment-record-meta">
              <span className={`payment-method-tag payment-method-${payment.payment_method}`}>
                {payment.payment_method}
              </span>
              <strong>{formatRupees(payment.amount)}</strong>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
