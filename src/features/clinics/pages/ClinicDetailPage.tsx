import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, Building2, CreditCard, MapPin, Phone, Users } from "lucide-react";
import { AdminLayout } from "../../admin/components/AdminLayout";
import { AdminPageHeading, AdminStatCard } from "../../admin/components/AdminDisplay";
import {
  adminPreviewClinics,
  formatAdminRupees,
  getClinicById,
  getClinicPerformance,
  getClinicPatients,
} from "../../admin/data";
import { usePatientPreview } from "../../patients/use-patient-preview";
import { usePayments } from "../../payments/use-payments";
import { useTreatments } from "../../treatments/use-treatments";

export function ClinicDetailPage() {
  const { clinicId } = useParams({ from: "/admin/clinics/$clinicId" });
  const { patients } = usePatientPreview();
  const { payments } = usePayments();
  const { sessions } = useTreatments();
  const clinic = getClinicById(adminPreviewClinics, clinicId);
  if (!clinic)
    return (
      <AdminLayout>
        <div className="admin-not-found">
          <Building2 size={25} />
          <p className="admin-eyebrow">CLINIC RECORD</p>
          <h1>Clinic not found</h1>
          <p>This clinic is not present in the available local preview data.</p>
          <Link to="/admin/clinics" className="admin-secondary-button">
            <ArrowLeft size={15} />
            Back to clinics
          </Link>
        </div>
      </AdminLayout>
    );
  const metrics = getClinicPerformance([clinic], patients, sessions, payments)[0];
  const clinicPatients = getClinicPatients(patients, clinic.clinic_name);
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="CLINIC DETAILS"
        title={clinic.clinic_name}
        description="Operational details available in the local preview."
        action={
          <Link to="/admin/clinics" className="admin-secondary-button">
            <ArrowLeft size={15} />
            All clinics
          </Link>
        }
      />
      <div className="admin-stats-grid admin-stats-grid-three">
        <AdminStatCard
          label="Patients"
          value={String(metrics?.total_patients ?? 0)}
          detail="Preview patient records"
          icon={<Users size={16} />}
        />
        <AdminStatCard
          label="Completed sessions"
          value={String(metrics?.total_sessions ?? 0)}
          detail="All available treatment dates"
          icon={<Building2 size={16} />}
        />
        <AdminStatCard
          label="Payments"
          value={formatAdminRupees(metrics?.total_collection ?? 0)}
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
          <span className="admin-active-badge">
            <i />
            {clinic.is_active ? "Active" : "Inactive"}
          </span>
        </div>
        <dl className="admin-detail-list">
          <div>
            <dt>
              <MapPin size={15} />
              Address
            </dt>
            <dd>{clinic.address || "Not included in local preview data"}</dd>
          </div>
          <div>
            <dt>
              <Phone size={15} />
              Contact number
            </dt>
            <dd>{clinic.contact_number || "Not included in local preview data"}</dd>
          </div>
          <div>
            <dt>
              <Users size={15} />
              Assigned staff
            </dt>
            <dd>{clinic.assigned_staff || "Not included in local preview data"}</dd>
          </div>
        </dl>
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="admin-eyebrow">PATIENTS AT THIS CLINIC</p>
            <h2>{clinicPatients.length} preview patients</h2>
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
    </AdminLayout>
  );
}
