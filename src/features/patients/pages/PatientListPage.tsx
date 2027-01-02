import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { MapPin, Plus, Search, Users } from "lucide-react";

import { PatientCard } from "../components/PatientCard";
import { ClinicWorkspaceLayout } from "../components/ClinicWorkspaceLayout";
import { searchPatients } from "../data";
import { usePatientPreview } from "../use-patient-preview";

export function PatientListPage() {
  const { patients } = usePatientPreview();
  const [searchQuery, setSearchQuery] = useState("");
  const filteredPatients = useMemo(
    () => searchPatients(patients, searchQuery),
    [patients, searchQuery],
  );

  return (
    <ClinicWorkspaceLayout activeTab="patients">
      <section className="page-intro" aria-labelledby="patients-title">
        <p className="eyebrow">
          <Users size={13} aria-hidden="true" /> PATIENTS <span className="eyebrow-divider">·</span>{" "}
          ANDHERI CLINIC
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
          <h2>{searchQuery.trim() ? "Search results" : "Patients at Andheri"}</h2>
          <p>
            {filteredPatients.length} {filteredPatients.length === 1 ? "record" : "records"}
          </p>
        </div>
        <span className="clinic-filter">
          <MapPin size={12} aria-hidden="true" /> Andheri
        </span>
      </div>

      {filteredPatients.length > 0 ? (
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
          <h2>{patients.length === 0 ? "No patients yet" : "No matching patients"}</h2>
          <p>
            {patients.length === 0
              ? "Add a patient to start this clinic's preview list."
              : "Try another name or mobile number, or add a new patient."}
          </p>
          <Link className="action-button action-primary" to="/patients/new">
            <Plus size={16} aria-hidden="true" /> Add patient
          </Link>
        </section>
      )}
      <p className="list-footnote">
        Patient information shown here is sample data for Andheri clinic.
      </p>
    </ClinicWorkspaceLayout>
  );
}
