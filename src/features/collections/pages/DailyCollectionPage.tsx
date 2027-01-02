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

import { ClinicWorkspaceLayout } from "../../patients/components/ClinicWorkspaceLayout";
import { usePatients } from "../../patients/patient-api";
import { DailyCollectionTransactions } from "../components/DailyCollectionTransactions";
import { formatCollectionDate, getClinicToday, shiftDate } from "../data";
import { useDailyCollection } from "../use-daily-collection";

function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount)}`;
}

export function DailyCollectionPage() {
  const [selectedDate, setSelectedDate] = useState(getClinicToday);
  const [selectedClinicId, setSelectedClinicId] = useState<number | null>(null);
  const patientData = usePatients();
  const selectedClinic =
    patientData.clinics.find((clinic) => clinic.id === selectedClinicId) ??
    patientData.clinics[0] ??
    null;
  const clinicId = selectedClinic?.id ?? null;
  const clinicPatients = patientData.patients.filter((patient) => patient.clinicId === clinicId);
  const collectionData = useDailyCollection(
    selectedDate,
    clinicId,
    clinicPatients.map((patient) => patient.id),
    !patientData.isLoading && !patientData.error,
  );
  const summary = collectionData.summary;

  return (
    <ClinicWorkspaceLayout activeTab="collections">
      <section className="page-intro collection-page-intro">
        <div className="page-title-row">
          <div>
            <p className="eyebrow">
              {selectedClinic?.clinic_name.toUpperCase() ?? "CLINIC WORKSPACE"}
            </p>
            <h1 className="workspace-title">Daily collection</h1>
            <p>Payment transactions recorded for one clinic date.</p>
          </div>
          <div className="collection-title-icon">
            <CircleDollarSign size={21} aria-hidden="true" />
          </div>
        </div>
      </section>

      {patientData.clinics.length > 0 && (
        <label className="collection-clinic-control">
          <span>Clinic</span>
          <select
            aria-label="Collection clinic"
            value={clinicId ?? ""}
            onChange={(event) => setSelectedClinicId(Number(event.target.value))}
          >
            {patientData.clinics.map((clinic) => (
              <option key={clinic.id} value={clinic.id}>
                {clinic.clinic_name}
              </option>
            ))}
          </select>
        </label>
      )}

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

      {patientData.isLoading && (
        <p className="profile-muted" role="status">
          Loading clinics and patients…
        </p>
      )}
      {!patientData.isLoading && !patientData.error && !selectedClinic && (
        <section className="collection-empty-state" role="status">
          <h2>No clinics available</h2>
          <p>Clinic collection data is unavailable.</p>
        </section>
      )}
      {(patientData.error || collectionData.error) && (
        <div className="form-error-banner" role="alert">
          <p>
            {(patientData.error ?? collectionData.error) instanceof Error
              ? (patientData.error ?? collectionData.error)?.message
              : "Collection data could not be loaded."}
          </p>
          <button
            className="action-button action-secondary"
            type="button"
            onClick={() => {
              void patientData.retry();
              void collectionData.retry();
            }}
          >
            Try again
          </button>
        </div>
      )}

      {collectionData.isLoading && !patientData.isLoading && (
        <p className="profile-muted" role="status">
          Loading collection…
        </p>
      )}
      {summary && !patientData.error && !collectionData.error && (
        <>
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
                patients={patientData.patients}
                method="cash"
              />
              <DailyCollectionTransactions
                payments={summary.transactions}
                patients={patientData.patients}
                method="online"
              />
            </div>
          )}
          <p className="collection-contract-note">
            Collections include saved patient payments for this clinic and date. Treatment charges
            and patient balances are not included.
          </p>
        </>
      )}
    </ClinicWorkspaceLayout>
  );
}
