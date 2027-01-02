import { Link } from "@tanstack/react-router";
import { Activity, ArrowRight, Building2, CircleDollarSign, CreditCard, Users } from "lucide-react";
import { AdminLayout } from "../components/AdminLayout";
import { AdminPageHeading, AdminStatCard } from "../components/AdminDisplay";
import {
  adminPreviewClinics,
  CLINIC_NETWORK_SIZE,
  formatAdminRupees,
  getClinicPerformance,
  getDashboardSummary,
  getOutstandingPatients,
} from "../data";
import { usePatientPreview } from "../../patients/use-patient-preview";
import { usePayments } from "../../payments/use-payments";
import { useTreatments } from "../../treatments/use-treatments";

export function AdminDashboardPage() {
  const { patients } = usePatientPreview();
  const { payments } = usePayments();
  const { sessions } = useTreatments();
  const metrics = getDashboardSummary(CLINIC_NETWORK_SIZE, patients, sessions, payments);
  const performance = getClinicPerformance(adminPreviewClinics, patients, sessions, payments);
  const outstanding = getOutstandingPatients(adminPreviewClinics, patients, sessions, payments);
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="PRACTICE OVERVIEW"
        title="Central dashboard"
        description="A network-wide view of clinic and patient activity."
      />
      <div className="admin-preview-notice">
        <strong>Sample data scope</strong>
        <span>
          Six clinics are in the product scope. This local preview currently contains detailed
          records for Andheri clinic only.
        </span>
      </div>
      <section className="admin-stats-grid" aria-label="Practice summary">
        <AdminStatCard
          label="Clinics in network"
          value={String(metrics.total_clinics)}
          detail="Configured V1 clinic scope"
          icon={<Building2 size={16} />}
        />
        <AdminStatCard
          label="Patients in preview"
          value={String(metrics.total_patients)}
          detail="Across the available clinic sample"
          icon={<Users size={16} />}
        />
        <AdminStatCard
          label="All-time payments"
          value={formatAdminRupees(metrics.total_collections)}
          detail="Patient-level transactions in preview"
          icon={<CreditCard size={16} />}
        />
        <AdminStatCard
          label={metrics.total_outstanding < 0 ? "Net patient credit" : "Net outstanding"}
          value={formatAdminRupees(Math.abs(metrics.total_outstanding))}
          detail="Completed session charges less payments"
          icon={<CircleDollarSign size={16} />}
        />
      </section>
      <div className="admin-dashboard-grid">
        <section className="admin-panel" aria-labelledby="clinic-performance-title">
          <div className="admin-panel-heading">
            <div>
              <p className="admin-eyebrow">AVAILABLE PREVIEW RECORDS</p>
              <h2 id="clinic-performance-title">Clinic performance</h2>
            </div>
            <Link to="/admin/clinics" className="admin-text-link">
              All clinics <ArrowRight size={14} />
            </Link>
          </div>
          {performance.length ? (
            <div className="admin-performance-list">
              {performance.map((clinic) => (
                <Link
                  className="admin-performance-row"
                  to="/admin/clinics/$clinicId"
                  params={{ clinicId: String(clinic.clinic_id) }}
                  key={clinic.clinic_id}
                >
                  <span className="admin-clinic-avatar">
                    <Building2 size={17} />
                  </span>
                  <span className="admin-performance-main">
                    <strong>{clinic.clinic_name}</strong>
                    <small>
                      {clinic.total_patients} patients · {clinic.total_sessions} completed sessions
                    </small>
                  </span>
                  <span className="admin-performance-value">
                    <strong>{formatAdminRupees(clinic.total_collection)}</strong>
                    <small>payments</small>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="admin-empty-state">
              <Building2 />
              <h3>No clinic records in preview</h3>
              <p>Clinic performance appears when clinic sample data is available.</p>
            </div>
          )}
        </section>
        <section className="admin-panel" aria-labelledby="outstanding-preview-title">
          <div className="admin-panel-heading">
            <div>
              <p className="admin-eyebrow">COMPLETED TREATMENTS</p>
              <h2 id="outstanding-preview-title">Outstanding balances</h2>
            </div>
            <Link to="/admin/outstanding" className="admin-text-link">
              View list <ArrowRight size={14} />
            </Link>
          </div>
          {outstanding.length ? (
            <ul className="admin-outstanding-list">
              {outstanding.slice(0, 4).map(({ patient, clinic, outstanding_balance }) => (
                <li key={patient.id}>
                  <Link to="/patients/$patientId" params={{ patientId: patient.id }}>
                    <span>
                      <strong>{patient.name}</strong>
                      <small>{clinic?.clinic_name ?? patient.clinic}</small>
                    </span>
                    <b>{formatAdminRupees(outstanding_balance)}</b>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="admin-empty-inline">
              <Activity size={17} />
              <span>No positive outstanding balances in the available preview.</span>
            </div>
          )}
          <p className="admin-contract-note">
            The backend outstanding list includes positive balances only. Aggregate negative net
            balance is shown as patient credit.
          </p>
        </section>
      </div>
      <div className="admin-dashboard-footer">
        <span>
          <Building2 size={15} /> Current preview clinic: {adminPreviewClinics[0]?.clinic_name}
        </span>
        <Link to="/admin/patients">
          Browse all preview patients <ArrowRight size={14} />
        </Link>
      </div>
    </AdminLayout>
  );
}
