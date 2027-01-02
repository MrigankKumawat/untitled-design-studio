import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Activity, Banknote, CalendarDays, CreditCard, Plus, Search, Users } from "lucide-react";
import { useState } from "react";

import { apiClient } from "../../../lib/api-client";
import { ClinicWorkspaceLayout } from "../components/ClinicWorkspaceLayout";
import { usePatients } from "../patient-api";
import { useDailyCollection } from "../../collections/use-daily-collection";
import { getClinicToday } from "../../collections/data";
import { useTreatmentSessions } from "../../treatments/treatment-api";

export function TodayPage() {
  const [today] = useState(getClinicToday);
  const [selectedClinicId, setSelectedClinicId] = useState<number | null>(null);
  const patientData = usePatients();
  const selectedClinic =
    patientData.clinics.find((clinic) => clinic.id === selectedClinicId) ??
    patientData.clinics[0] ??
    null;
  const clinicId = selectedClinic?.id ?? null;
  const clinicPatients = patientData.patients.filter((patient) => patient.clinicId === clinicId);
  const patientIds = clinicPatients.map((patient) => patient.id);

  const collection = useDailyCollection(
    today,
    clinicId,
    patientIds,
    !patientData.isLoading && !patientData.error,
  );
  const treatmentData = useTreatmentSessions(patientIds);
  const activity = useQuery({
    queryKey: ["reports", "patient-activity", clinicId, today],
    queryFn: () => apiClient.getPatientActivityReport(today, today, clinicId ?? undefined),
    enabled: typeof window !== "undefined" && clinicId !== null,
    retry: false,
  });

  const todaySessions = treatmentData.sessions.filter(
    (session) =>
      session.treatment_date === today &&
      (session.status === "scheduled" || session.status === "completed"),
  );
  const sessionsByPatient = new Map(clinicPatients.map((patient) => [patient.id, patient]));
  const isActivityLoading = treatmentData.isLoading || activity.isLoading;
  const activityError = treatmentData.error ?? activity.error;

  return (
    <ClinicWorkspaceLayout activeTab="today">
      <section className="welcome-block" aria-labelledby="welcome-title">
        <p className="eyebrow">RECOVERY, ONE STEP AT A TIME</p>
        <h1 id="welcome-title">
          “Every small step in rehabilitation is progress toward a stronger tomorrow.”
        </h1>
        <p className="welcome-date">
          <CalendarDays size={14} aria-hidden="true" /> {formatDashboardDate(today)}
        </p>
      </section>

      <div className="quick-actions">
        <Link className="action-button action-primary" to="/patients/new">
          <Plus size={17} aria-hidden="true" /> Add patient
        </Link>
        <Link className="action-button action-secondary" to="/patients">
          <Search size={16} aria-hidden="true" /> Find patient
        </Link>
      </div>

      {patientData.isLoading ? (
        <p className="profile-muted" role="status">
          Loading clinic information…
        </p>
      ) : patientData.error ? (
        <DataError
          message={
            patientData.error instanceof Error
              ? patientData.error.message
              : "Clinic information could not be loaded."
          }
          retry={() => void patientData.retry()}
        />
      ) : selectedClinic ? (
        <>
          {patientData.clinics.length > 1 && (
            <label className="collection-clinic-control today-clinic-control">
              <span>Clinic</span>
              <select
                aria-label="Today's clinic"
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

          <section
            className="collection-card"
            id="collection-panel"
            aria-labelledby="collection-title"
          >
            <div className="collection-header">
              <div>
                <p className="collection-kicker">{selectedClinic.clinic_name}</p>
                <h2 id="collection-title">Today&apos;s collection</h2>
              </div>
              <span className="today-chip">Today</span>
            </div>
            {collection.isLoading ? (
              <p className="today-loading" role="status">
                Loading today&apos;s collection…
              </p>
            ) : collection.error ? (
              <DataError
                message={
                  collection.error instanceof Error
                    ? collection.error.message
                    : "Collection data could not be loaded."
                }
                retry={() => void collection.retry()}
              />
            ) : collection.summary ? (
              <>
                <p className="collection-total">
                  {formatRupees(collection.summary.total_collection)}
                </p>
                <div className="collection-breakdown">
                  <div className="collection-method">
                    <span>
                      <Banknote size={14} aria-hidden="true" /> Cash
                    </span>
                    <strong>{formatRupees(collection.summary.cash_collection)}</strong>
                  </div>
                  <div className="collection-method">
                    <span>
                      <CreditCard size={14} aria-hidden="true" /> Online
                    </span>
                    <strong>{formatRupees(collection.summary.online_collection)}</strong>
                  </div>
                </div>
                <div className="collection-footnote">
                  {collection.summary.transaction_count === 0
                    ? "No payment transactions recorded for this clinic today."
                    : `${collection.summary.transaction_count} payment ${collection.summary.transaction_count === 1 ? "transaction" : "transactions"} recorded today.`}
                </div>
              </>
            ) : (
              <p className="today-loading" role="status">
                Collection data is not available.
              </p>
            )}
          </section>

          {isActivityLoading ? (
            <p className="profile-muted" role="status">
              Loading today&apos;s clinic activity…
            </p>
          ) : activityError ? (
            <DataError
              message={
                activityError instanceof Error
                  ? activityError.message
                  : "Clinic activity could not be loaded."
              }
              retry={() => {
                void treatmentData.retry();
                void activity.refetch();
              }}
            />
          ) : activity.data ? (
            <>
              <section className="metrics-grid" aria-label="Today's clinic activity">
                <MetricTile
                  value={String(todaySessions.length)}
                  label="Sessions"
                  note="scheduled or completed"
                  icon={<Activity size={15} />}
                />
                <MetricTile
                  value={String(activity.data.total_patients_treated)}
                  label="Patients"
                  note="treated today"
                  icon={<Users size={15} />}
                />
                <MetricTile
                  value={String(activity.data.total_patients_registered)}
                  label="New"
                  note="registered today"
                  icon={<Plus size={15} />}
                />
              </section>

              <section className="activity-section" aria-labelledby="activity-title">
                <div className="section-heading">
                  <div>
                    <p className="section-kicker">{selectedClinic.clinic_name}</p>
                    <h2 id="activity-title">Today&apos;s sessions</h2>
                  </div>
                  <span className="activity-count">
                    {todaySessions.length} {todaySessions.length === 1 ? "session" : "sessions"}
                  </span>
                </div>
                {todaySessions.length ? (
                  <div className="activity-card">
                    {todaySessions.map((session) => {
                      const patient = sessionsByPatient.get(session.patient);
                      return (
                        <article className="activity-row" key={session.id}>
                          <div className="activity-person">
                            <div className="activity-copy">
                              {patient ? (
                                <Link
                                  to="/patients/$patientId"
                                  params={{ patientId: String(patient.id) }}
                                  className="today-session-patient"
                                >
                                  {patient.name}
                                </Link>
                              ) : (
                                <h3>Patient record unavailable</h3>
                              )}
                              <p>{session.description || "Treatment session"}</p>
                            </div>
                          </div>
                          <span className={`treatment-status treatment-status-${session.status}`}>
                            {session.status}
                          </span>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="activity-card today-empty-state" role="status">
                    <Activity size={18} aria-hidden="true" />
                    <p>No scheduled or completed sessions are recorded for this clinic today.</p>
                  </div>
                )}
              </section>
            </>
          ) : (
            <div className="activity-card today-empty-state" role="status">
              <Users size={18} aria-hidden="true" />
              <p>No clinic activity records are available for today.</p>
            </div>
          )}
        </>
      ) : (
        <section className="collection-empty-state today-no-clinics" role="status">
          <Users size={20} aria-hidden="true" />
          <h2>No clinics are available</h2>
          <p>Add a clinic before viewing clinic activity and collection.</p>
        </section>
      )}
    </ClinicWorkspaceLayout>
  );
}

function formatDashboardDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1)));
}

function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount)}`;
}

function MetricTile({
  value,
  label,
  note,
  icon,
}: {
  value: string;
  label: string;
  note: string;
  icon: React.ReactNode;
}) {
  return (
    <article className="metric-tile">
      <div className="metric-icon" aria-hidden="true">
        {icon}
      </div>
      <strong>{value}</strong>
      <span>{label}</span>
      <small>{note}</small>
    </article>
  );
}

function DataError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="today-data-error" role="alert">
      <p>{message}</p>
      <button className="action-button action-secondary" type="button" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
