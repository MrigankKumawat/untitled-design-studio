import { Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Building2, CreditCard, MapPin, Pencil, Phone, Users } from "lucide-react";
import { AdminLayout } from "../../admin/components/AdminLayout";
import { AdminPageHeading, AdminStatCard } from "../../admin/components/AdminDisplay";
import { AdminQueryError, AdminQueryLoading } from "../../admin/components/AdminQueryState";
import { formatAdminRupees } from "../../admin/data";
import { useAdminClinic, useAdminClinicPerformance, useUpdateClinic } from "../../admin/admin-api";
import { usePatients } from "../../patients/patient-api";
import { ClinicEditorForm } from "../components/ClinicEditorForm";

export function ClinicDetailPage() {
  const [isEditing, setIsEditing] = useState(false);
  const { clinicId } = useParams({ from: "/admin/clinics/$clinicId" });
  const clinicQuery = useAdminClinic(clinicId);
  const performanceQuery = useAdminClinicPerformance();
  const patientsQuery = usePatients();
  const updateClinic = useUpdateClinic(clinicId);
  const clinic = clinicQuery.data;
  const metrics = performanceQuery.data?.find((item) => item.clinic_id === clinic?.id);
  const clinicPatients = patientsQuery.patients.filter(
    (patient) => patient.clinicId === clinic?.id,
  );
  const error = clinicQuery.error ?? performanceQuery.error ?? patientsQuery.error;
  const retry = () =>
    void Promise.all([clinicQuery.refetch(), performanceQuery.refetch(), patientsQuery.retry()]);
  return (
    <AdminLayout>
      {error ? (
        <AdminQueryError
          message={error instanceof Error ? error.message : "Clinic data is unavailable."}
          retry={retry}
        />
      ) : clinicQuery.isLoading || performanceQuery.isLoading || patientsQuery.isLoading ? (
        <AdminQueryLoading>Loading clinic details…</AdminQueryLoading>
      ) : !clinic ? (
        <div className="admin-not-found">
          <Building2 size={25} />
          <p className="admin-eyebrow">CLINIC RECORD</p>
          <h1>Clinic not found</h1>
          <p>This clinic ID was not found by the backend.</p>
          <Link to="/admin/clinics" className="admin-secondary-button">
            <ArrowLeft size={15} />
            Back to clinics
          </Link>
        </div>
      ) : (
        <>
          <AdminPageHeading
            eyebrow="CLINIC DETAILS"
            title={clinic.clinic_name}
            description="Operational details from the Django clinic and performance APIs."
            action={
              <div className="admin-clinic-detail-actions">
                <button
                  className="admin-secondary-button"
                  type="button"
                  onClick={() => setIsEditing((editing) => !editing)}
                >
                  <Pencil size={14} />
                  {isEditing ? "Close editor" : "Edit clinic"}
                </button>
                <Link to="/admin/clinics" className="admin-secondary-button">
                  <ArrowLeft size={15} />
                  All clinics
                </Link>
              </div>
            }
          />
          {isEditing && (
            <section
              className="admin-panel admin-clinic-editor-panel"
              aria-labelledby="edit-clinic-title"
            >
              <div className="admin-panel-heading">
                <div>
                  <p className="admin-eyebrow">CLINIC MANAGEMENT</p>
                  <h2 id="edit-clinic-title">Edit clinic information</h2>
                </div>
              </div>
              <ClinicEditorForm
                initialValues={{
                  clinic_name: clinic.clinic_name,
                  contact_number: clinic.contact_number,
                  address: clinic.address,
                  assigned_staff: clinic.assigned_staff,
                }}
                submitLabel="Save changes"
                onCancel={() => setIsEditing(false)}
                onSave={async (values) => {
                  await updateClinic.mutateAsync(values);
                  setIsEditing(false);
                }}
              />
            </section>
          )}
          <div className="admin-stats-grid admin-stats-grid-three">
            <AdminStatCard
              label="Patients"
              value={String(metrics?.total_patients ?? 0)}
              detail="Backend clinic performance"
              icon={<Users size={16} />}
            />
            <AdminStatCard
              label="Completed sessions"
              value={String(metrics?.total_sessions ?? 0)}
              detail="Completed sessions for this clinic"
              icon={<Building2 size={16} />}
            />
            <AdminStatCard
              label="Payments"
              value={formatAdminRupees(Number(metrics?.total_collection ?? 0))}
              detail="All-time patient transactions"
              icon={<CreditCard size={16} />}
            />
          </div>
          <section className="admin-panel admin-clinic-detail-panel">
            <div className="admin-panel-heading">
              <div>
                <p className="admin-eyebrow">BACKEND CLINIC FIELDS</p>
                <h2>Clinic information</h2>
              </div>
              <span
                className={`admin-active-badge ${clinic.is_active ? "" : "admin-active-badge-inactive"}`}
              >
                <i />
                {clinic.is_active ? "Active" : "Inactive"}
              </span>
              <button
                className="admin-secondary-button"
                type="button"
                disabled={updateClinic.isPending}
                onClick={() =>
                  void updateClinic.mutateAsync({ is_active: !clinic.is_active }).catch(() => {})
                }
              >
                {updateClinic.isPending
                  ? "Saving status…"
                  : clinic.is_active
                    ? "Deactivate clinic"
                    : "Activate clinic"}
              </button>
            </div>
            {updateClinic.isError && (
              <p className="admin-form-error" role="alert">
                {updateClinic.error instanceof Error
                  ? updateClinic.error.message
                  : "Clinic status could not be updated."}
              </p>
            )}
            <dl className="admin-detail-list">
              <div>
                <dt>
                  <MapPin size={15} />
                  Address
                </dt>
                <dd>{clinic.address || "No address provided"}</dd>
              </div>
              <div>
                <dt>
                  <Phone size={15} />
                  Contact number
                </dt>
                <dd>{clinic.contact_number || "No contact number provided"}</dd>
              </div>
              <div>
                <dt>
                  <Users size={15} />
                  Assigned staff
                </dt>
                <dd>{clinic.assigned_staff || "No assigned staff listed"}</dd>
              </div>
            </dl>
          </section>
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <p className="admin-eyebrow">PATIENTS AT THIS CLINIC</p>
                <h2>{clinicPatients.length} patients</h2>
              </div>
              <Link to="/admin/patients" className="admin-text-link">
                Central directory
              </Link>
            </div>
            {clinicPatients.length ? (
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
                    {clinicPatients.map((patient) => (
                      <tr key={patient.id}>
                        <td>
                          <Link
                            to="/patients/$patientId"
                            params={{ patientId: patient.id }}
                            className="admin-table-primary"
                          >
                            {patient.name}
                            <small>{patient.id}</small>
                          </Link>
                        </td>
                        <td>{patient.mobile}</td>
                        <td>{clinic.clinic_name}</td>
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
              <div className="admin-empty-inline">
                <Users size={17} />
                No patient records are available for this clinic.
              </div>
            )}
          </section>
        </>
      )}
    </AdminLayout>
  );
}
