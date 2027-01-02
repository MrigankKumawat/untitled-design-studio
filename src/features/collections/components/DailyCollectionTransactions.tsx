import { CalendarDays, CreditCard, UserRound } from "lucide-react";

import type { Patient } from "../../patients/data";
import type { Payment } from "../../payments/types";

function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount)}`;
}

function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1)));
}

export function DailyCollectionTransactions({
  payments,
  patients,
  method,
}: {
  payments: readonly Payment[];
  patients: readonly Patient[];
  method: "cash" | "online";
}) {
  const transactions = payments.filter((payment) => payment.payment_method === method);
  return (
    <section className="collection-method-section" aria-labelledby={`${method}-transactions-title`}>
      <div className="collection-method-heading">
        <div className={`collection-method-icon collection-method-icon-${method}`}>
          <CreditCard size={16} aria-hidden="true" />
        </div>
        <div>
          <h2 id={`${method}-transactions-title`}>{method === "cash" ? "Cash" : "Online"}</h2>
          <p>
            {transactions.length} {transactions.length === 1 ? "transaction" : "transactions"}
          </p>
        </div>
      </div>
      {transactions.length === 0 ? (
        <p className="collection-method-empty">No {method} payments for this date.</p>
      ) : (
        <ul className="collection-transaction-list">
          {transactions.map((payment) => {
            const patient = patients.find((item) => item.id === payment.patient);
            return (
              <li className="collection-transaction" key={payment.id}>
                <div className="collection-transaction-patient">
                  <UserRound size={15} aria-hidden="true" />
                  <div>
                    <strong>{patient?.name ?? "Unknown patient"}</strong>
                    <span>{patient?.id ?? payment.patient}</span>
                  </div>
                </div>
                <div className="collection-transaction-amount">
                  <strong>{formatRupees(payment.amount)}</strong>
                  <span>
                    <CalendarDays size={12} aria-hidden="true" /> {formatDate(payment.payment_date)}
                  </span>
                </div>
                {(payment.transaction_reference || payment.notes) && (
                  <p className="collection-transaction-detail">
                    {payment.transaction_reference && `Reference: ${payment.transaction_reference}`}
                    {payment.transaction_reference && payment.notes && " · "}
                    {payment.notes}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
