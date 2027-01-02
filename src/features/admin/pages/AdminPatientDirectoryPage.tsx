import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Building2, Search, Users } from "lucide-react";
import { AdminLayout } from "../components/AdminLayout";
import { AdminPageHeading } from "../components/AdminDisplay";
import { searchAdminPatients } from "../data";
import { usePatients } from "../../patients/patient-api";

export function AdminPatientDirectoryPage() {
  const [query, setQuery] = useState("");
  const [clinic, setClinic] = useState("");
  const { patients, clinics, isLoading, error, retry } = usePatients(query);
  const filtered = useMemo(
    () => searchAdminPatients(patients, query, clinic),
    [patients, query, clinic],
  );
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="CENTRAL DIRECTORY"
        title="Patients"
        description="Search patient records across all clinics."
      />
      <div className="admin-live-data-notice">
        <strong>Live patient directory</strong>
        <span>Patient records are loaded from the PhysioFlow API.</span>
      </div>
      <section className="admin-panel">
        <div className="admin-directory-controls">
          <label className="admin-search">
            <Search size={17} />
            <span className="sr-only">Search patients by name or mobile number</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or mobile number"
            />
          </label>
          <label className="admin-filter-label">
            Clinic
            <select
              aria-label="Filter patients by clinic"
              value={clinic}
              onChange={(event) => setClinic(event.target.value)}
            >
              <option value="">All available clinics</option>
              {clinics.map((item) => (
                <option key={item.id} value={item.clinic_name}>
                  {item.clinic_name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="admin-panel-heading admin-list-result-heading">
          <h2>
            {filtered.length} {filtered.length === 1 ? "patient" : "patients"}
          </h2>
        </div>
        {isLoading ? (
          <div className="admin-empty-state" role="status">
            Loading patients…
          </div>
        ) : error ? (
          <div className="admin-empty-state" role="alert">
            <h2>Patient records could not be loaded</h2>
            <p>{error instanceof Error ? error.message : "The patient service is unavailable."}</p>
            <button className="admin-row-link" type="button" onClick={() => void retry()}>
              Try again
            </button>
          </div>
        ) : filtered.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Mobile</th>
                  <th>Clinic</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((patient) => (
                  <tr key={patient.id}>
                    <td>
                      <Link
                        className="admin-table-primary"
                        to="/patients/$patientId"
                        params={{ patientId: patient.id }}
                      >
                        {patient.name}
                        <small>{patient.id}</small>
                      </Link>
                    </td>
                    <td>{patient.mobile}</td>
                    <td>
                      <span className="admin-clinic-cell">
                        <Building2 size={14} />
                        {patient.clinic}
                      </span>
                    </td>
                    <td>
                      <Link
                        to="/patients/$patientId"
                        params={{ patientId: patient.id }}
                        className="admin-row-link"
                      >
                        Open profile
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty-state">
            <Users />
            <h2>
              {query || clinic ? "No patients match this search" : "No patient records available"}
            </h2>
            <p>Try another name, mobile number, ID, or clinic filter.</p>
          </div>
        )}
      </section>
    </AdminLayout>
  );
}
