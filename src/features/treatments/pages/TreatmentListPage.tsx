import { Link } from "@tanstack/react-router";
import { Plus, Search, Stethoscope } from "lucide-react";
import { useMemo, useState } from "react";

import { ClinicWorkspaceLayout } from "../../patients/components/ClinicWorkspaceLayout";
import { usePatients } from "../../patients/patient-api";
import { TreatmentSessionList } from "../components/TreatmentSessionList";
import { useTreatmentMutations, useTreatmentSessions } from "../treatment-api";
import type { TreatmentStatus } from "../types";

const filters: Array<{ value: "all" | TreatmentStatus; label: string }> = [
  { value: "all", label: "All sessions" },
  { value: "scheduled", label: "Scheduled" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export function TreatmentListPage() {
  const patientData = usePatients();
  const patients = patientData.patients;
  const treatmentData = useTreatmentSessions(patients.map((patient) => patient.id));
  const { updateStatus, isUpdating } = useTreatmentMutations();
  const sessions = treatmentData.sessions;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("all");
  const visibleSessions = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return [...sessions]
      .sort((left, right) => right.treatment_date.localeCompare(left.treatment_date))
      .filter((session) => filter === "all" || session.status === filter)
      .filter((session) => {
        if (!normalized) return true;
        const patient = patients.find((item) => item.id === session.patient);
        return `${patient?.name ?? ""} ${session.description}`
          .toLocaleLowerCase()
          .includes(normalized);
      });
  }, [filter, patients, query, sessions]);

  return (
    <ClinicWorkspaceLayout activeTab="treatments">
      <section className="page-intro treatment-page-intro">
        <div className="page-title-row">
          <div>
            <p className="eyebrow">CLINIC WORKSPACE</p>
            <h1 className="workspace-title">Treatment sessions</h1>
            <p>Review sessions recorded for your patients.</p>
          </div>
          <Link
            className="round-add-button"
            to="/treatments/new"
            aria-label="Add treatment session"
          >
            <Plus size={20} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <label className="search-box treatment-search">
        <Search size={17} aria-hidden="true" />
        <span className="sr-only">Search by patient or treatment description</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search patient or treatment"
        />
      </label>
      <div className="treatment-filters" aria-label="Filter treatment sessions">
        {filters.map((item) => (
          <button
            className={
              filter === item.value
                ? "treatment-filter treatment-filter-active"
                : "treatment-filter"
            }
            key={item.value}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="list-heading treatment-list-heading">
        <div>
          <h2>Session records</h2>
          <p>
            {visibleSessions.length} {visibleSessions.length === 1 ? "session" : "sessions"}
          </p>
        </div>
      </div>
      {(patientData.isLoading || treatmentData.isLoading) && (
        <p className="profile-muted" role="status">
          Loading treatment sessions…
        </p>
      )}
      {(patientData.error || treatmentData.error) && (
        <div className="form-error-banner" role="alert">
          <p>
            {(patientData.error ?? treatmentData.error) instanceof Error
              ? (patientData.error ?? treatmentData.error)?.message
              : "Treatment sessions could not be loaded."}
          </p>
          <button
            className="action-button action-secondary"
            type="button"
            onClick={() => {
              void patientData.retry();
              void treatmentData.retry();
            }}
          >
            Try again
          </button>
        </div>
      )}
      {patientData.isLoading ||
      treatmentData.isLoading ||
      patientData.error ||
      treatmentData.error ? null : sessions.length > 0 && visibleSessions.length === 0 ? (
        <div className="treatment-empty-state" role="status">
          <div className="profile-empty-icon">
            <Stethoscope size={18} aria-hidden="true" />
          </div>
          <h3>No matching sessions</h3>
          <p>Try another patient name, treatment description, or status.</p>
        </div>
      ) : (
        <TreatmentSessionList
          sessions={visibleSessions}
          patients={patients}
          onStatusChange={updateStatus}
          isUpdating={isUpdating}
          emptyTitle="No sessions recorded yet"
          emptyMessage="Treatment sessions will appear here after they are added."
        />
      )}
    </ClinicWorkspaceLayout>
  );
}
