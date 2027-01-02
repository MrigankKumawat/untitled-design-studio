import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  CreditCard,
  Wallet,
} from "lucide-react";
import { useState } from "react";

import { DEMO_CLINIC } from "../../patients/data";
import { ClinicWorkspaceLayout } from "../../patients/components/ClinicWorkspaceLayout";
import { usePatientPreview } from "../../patients/use-patient-preview";
import { DailyCollectionTransactions } from "../components/DailyCollectionTransactions";
import { formatCollectionDate, getClinicToday, shiftDate } from "../data";
import { useDailyCollection } from "../use-daily-collection";

function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount)}`;
}

export function DailyCollectionPage() {
  const [selectedDate, setSelectedDate] = useState(getClinicToday);
  const summary = useDailyCollection(selectedDate);
  const { patients } = usePatientPreview();

  return (
    <ClinicWorkspaceLayout activeTab="collections">
      <section className="page-intro collection-page-intro">
        <div className="page-title-row">
          <div>
            <p className="eyebrow">{DEMO_CLINIC.toUpperCase()}</p>
            <h1 className="workspace-title">Daily collection</h1>
            <p>Payment transactions recorded for one clinic date.</p>
          </div>
          <div className="collection-title-icon">
            <CircleDollarSign size={21} aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className="collection-date-card" aria-label="Select collection date">
        <button
          className="collection-date-arrow"
          type="button"
          aria-label="Previous date"
          onClick={() => setSelectedDate((date) => shiftDate(date, -1))}
        >
          <ArrowLeft size={17} aria-hidden="true" />
        </button>
        <label className="collection-date-control">
          <span>
            <CalendarDays size={14} aria-hidden="true" /> Collection date
          </span>
          <input
            aria-label="Collection date"
            type="date"
            value={selectedDate}
            onChange={(event) => {
              if (event.target.value) setSelectedDate(event.target.value);
            }}
          />
        </label>
        <button
          className="collection-date-arrow"
          type="button"
          aria-label="Next date"
          onClick={() => setSelectedDate((date) => shiftDate(date, 1))}
        >
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </section>
      <p className="collection-selected-date">{formatCollectionDate(selectedDate)}</p>

      <section className="collection-summary-grid" aria-label="Collection summary">
        <article className="collection-total-card">
          <div className="collection-summary-label">
            <CircleDollarSign size={15} aria-hidden="true" /> Total collection
          </div>
          <strong>{formatRupees(summary.total_collection)}</strong>
          <p>
            {summary.transaction_count}{" "}
            {summary.transaction_count === 1 ? "transaction" : "transactions"}
          </p>
        </article>
        <article className="collection-breakdown-card">
          <div className="collection-summary-label">
            <Wallet size={15} aria-hidden="true" /> Cash
          </div>
          <strong>{formatRupees(summary.cash_collection)}</strong>
        </article>
        <article className="collection-breakdown-card">
          <div className="collection-summary-label">
            <CreditCard size={15} aria-hidden="true" /> Online
          </div>
          <strong>{formatRupees(summary.online_collection)}</strong>
        </article>
      </section>

      {summary.transaction_count === 0 ? (
        <section className="collection-empty-state" role="status">
          <div className="profile-empty-icon">
            <CalendarDays size={18} aria-hidden="true" />
          </div>
          <h2>No collections for this date</h2>
          <p>
            There are no payment transactions recorded for {formatCollectionDate(selectedDate)}.
          </p>
          <Link className="action-button action-secondary" to="/payments">
            View payments
          </Link>
        </section>
      ) : (
        <div className="collection-method-grid">
          <DailyCollectionTransactions
            payments={summary.transactions}
            patients={patients}
            method="cash"
          />
          <DailyCollectionTransactions
            payments={summary.transactions}
            patients={patients}
            method="online"
          />
        </div>
      )}
      <p className="collection-contract-note">
        Collections include saved patient payments for this clinic and date. Treatment charges and
        patient balances are not included.
      </p>
    </ClinicWorkspaceLayout>
  );
}
