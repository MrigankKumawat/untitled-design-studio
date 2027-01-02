import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Building2, Search, Users } from "lucide-react";
import { AdminLayout } from "../components/AdminLayout";
import { AdminPageHeading } from "../components/AdminDisplay";
import { adminPreviewClinics, searchAdminPatients } from "../data";
import { usePatientPreview } from "../../patients/use-patient-preview";

export function AdminPatientDirectoryPage() {
  const { patients } = usePatientPreview();
  const [query, setQuery] = useState("");
  const [clinic, setClinic] = useState("");
  const filtered = useMemo(
    () => searchAdminPatients(patients, query, clinic),
    [patients, query, clinic],
  );
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="CENTRAL DIRECTORY"
        title="Patients"
        description="Search patient records across the clinics represented in this preview."
      />
      <div className="admin-preview-notice">
        <strong>Clinic coverage</strong>
        <span>
          Patient records are currently available for Andheri clinic only. No patient is reassigned
          from this workspace.
        </span>
      </div>
      <section className="admin-panel">
        <div className="admin-directory-controls">
          <label className="admin-search">
            <Search size={17} />
            <span className="sr-only">Search patients by name, mobile, or ID</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, mobile, or patient ID"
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
              {adminPreviewClinics.map((item) => (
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
        {filtered.length ? (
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
