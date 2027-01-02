import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { MapPin, Plus, Search, Users } from "lucide-react";

import { PatientCard } from "../components/PatientCard";
import { ClinicWorkspaceLayout } from "../components/ClinicWorkspaceLayout";
import { usePatients } from "../patient-api";

export function PatientListPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const { patients, isLoading, error, retry } = usePatients(searchQuery);

  const filteredPatients = patients;

  return (
    <ClinicWorkspaceLayout activeTab="patients">
      <section className="page-intro" aria-labelledby="patients-title">
        <p className="eyebrow">
          <Users size={13} aria-hidden="true" /> PATIENTS <span className="eyebrow-divider">·</span>{" "}
          ALL CLINICS
        </p>
        <div className="page-title-row">
          <div>
            <h1 id="patients-title">Find a patient</h1>
            <p>Search your clinic&apos;s patient records.</p>
          </div>
          <Link className="round-add-button" to="/patients/new" aria-label="Add new patient">
            <Plus size={20} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <label className="search-box">
        <Search size={18} aria-hidden="true" />
        <span className="sr-only">Search patients by name or mobile number</span>
        <input
          aria-label="Search patients by name or mobile number"
          autoComplete="off"
          onChange={(event) => setSearchQuery(event.currentTarget.value)}
          placeholder="Search name or mobile number"
          type="search"
          value={searchQuery}
        />
        {searchQuery && (
          <button
            className="clear-search"
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </label>

      <div className="list-heading">
        <div>
          <h2>{searchQuery.trim() ? "Search results" : "Patients"}</h2>
          <p>
            {filteredPatients.length} {filteredPatients.length === 1 ? "record" : "records"}
          </p>
        </div>
        <span className="clinic-filter">
          <MapPin size={12} aria-hidden="true" /> All clinics
        </span>
      </div>

      {isLoading ? (
        <section className="patient-empty-state" role="status">
          Loading patients…
        </section>
      ) : error ? (
        <section className="patient-empty-state" role="alert">
          <h2>Patients could not be loaded</h2>
          <p>{error instanceof Error ? error.message : "The patient service is unavailable."}</p>
          <button
            className="action-button action-secondary"
            type="button"
            onClick={() => void retry()}
          >
            Try again
          </button>
        </section>
      ) : filteredPatients.length > 0 ? (
        <div className="patient-list">
          {filteredPatients.map((patient) => (
            <PatientCard key={patient.id} patient={patient} />
          ))}
        </div>
      ) : (
        <section className="patient-empty-state" aria-live="polite">
          <div className="empty-search-icon">
            <Search size={22} aria-hidden="true" />
          </div>
          <h2>
            {!searchQuery.trim() && patients.length === 0
              ? "No patients yet"
              : "No matching patients"}
          </h2>
          <p>
            {!searchQuery.trim() && patients.length === 0
              ? "Add a patient to start this clinic's patient list."
              : "Try another name or mobile number, or add a new patient."}
          </p>
          <Link className="action-button action-primary" to="/patients/new">
            <Plus size={16} aria-hidden="true" /> Add patient
          </Link>
        </section>
      )}
      <p className="list-footnote">Patient records are loaded from the PhysioFlow API.</p>
    </ClinicWorkspaceLayout>
  );
}
