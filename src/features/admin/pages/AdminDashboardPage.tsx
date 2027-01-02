import { Link } from "@tanstack/react-router";
import { Activity, ArrowRight, Building2, CircleDollarSign, CreditCard, Users } from "lucide-react";
import { AdminLayout } from "../components/AdminLayout";
import { AdminPageHeading, AdminStatCard } from "../components/AdminDisplay";
import { AdminQueryError, AdminQueryLoading } from "../components/AdminQueryState";
import {
  useAdminClinicPerformance,
  useAdminDashboardSummary,
  useAdminOutstandingPayments,
} from "../admin-api";
import { formatAdminRupees } from "../data";

export function AdminDashboardPage() {
  const summary = useAdminDashboardSummary();
  const performance = useAdminClinicPerformance();
  const outstanding = useAdminOutstandingPayments();
  const error = summary.error ?? performance.error ?? outstanding.error;
  const retry = () =>
    void Promise.all([summary.refetch(), performance.refetch(), outstanding.refetch()]);
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="PRACTICE OVERVIEW"
        title="Central dashboard"
        description="A network-wide view of clinic and patient activity."
      />
      {error ? (
        <AdminQueryError
          message={error instanceof Error ? error.message : "Dashboard data is unavailable."}
          retry={retry}
        />
      ) : summary.isLoading || performance.isLoading || outstanding.isLoading ? (
        <AdminQueryLoading>Loading dashboard data…</AdminQueryLoading>
      ) : (
        <>
          {summary.data && (
            <section className="admin-stats-grid" aria-label="Practice summary">
              <AdminStatCard
                label="Clinics in network"
                value={String(summary.data.total_clinics)}
                detail="Configured clinics"
                icon={<Building2 size={16} />}
              />
              <AdminStatCard
                label="Patients"
                value={String(summary.data.total_patients)}
                detail="Across all clinics"
                icon={<Users size={16} />}
              />
              <AdminStatCard
                label="All-time payments"
                value={formatAdminRupees(Number(summary.data.total_collections))}
                detail="Patient-level transactions"
                icon={<CreditCard size={16} />}
              />
              <AdminStatCard
                label={
                  Number(summary.data.total_outstanding) < 0
                    ? "Net patient credit"
                    : "Net outstanding"
                }
                value={formatAdminRupees(Math.abs(Number(summary.data.total_outstanding)))}
                detail="Completed session charges less payments"
                icon={<CircleDollarSign size={16} />}
              />
            </section>
          )}
          <div className="admin-dashboard-grid">
            <section className="admin-panel" aria-labelledby="clinic-performance-title">
              <div className="admin-panel-heading">
                <div>
                  <p className="admin-eyebrow">LIVE BACKEND DATA</p>
                  <h2 id="clinic-performance-title">Clinic performance</h2>
                </div>
                <Link to="/admin/clinics" className="admin-text-link">
                  All clinics <ArrowRight size={14} />
                </Link>
              </div>
              {performance.data?.length ? (
                <div className="admin-performance-list">
                  {performance.data.map((clinic) => (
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
                          {clinic.total_patients} patients · {clinic.total_sessions} completed
                          sessions
                        </small>
                      </span>
                      <span className="admin-performance-value">
                        <strong>{formatAdminRupees(Number(clinic.total_collection))}</strong>
                        <small>payments</small>
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="admin-empty-state">
                  <Building2 />
                  <h3>No clinic performance records</h3>
                  <p>Performance data is not available from the backend.</p>
                </div>
              )}
            </section>
            <section className="admin-panel" aria-labelledby="outstanding-title">
              <div className="admin-panel-heading">
                <div>
                  <p className="admin-eyebrow">POSITIVE BALANCES</p>
                  <h2 id="outstanding-title">Outstanding balances</h2>
                </div>
                <Link to="/admin/outstanding" className="admin-text-link">
                  View list <ArrowRight size={14} />
                </Link>
              </div>
              {outstanding.data?.length ? (
                <ul className="admin-outstanding-list">
                  {outstanding.data.slice(0, 4).map((row) => {
                    const clinic = performance.data?.find(
                      (item) => item.clinic_id === row.clinic_id,
                    );
                    return (
                      <li key={row.patient_id}>
                        <Link
                          to="/patients/$patientId"
                          params={{ patientId: String(row.patient_id) }}
                        >
                          <span>
                            <strong>{row.patient_name}</strong>
                            <small>{clinic?.clinic_name ?? `Clinic ${row.clinic_id}`}</small>
                          </span>
                          <b>{formatAdminRupees(Number(row.outstanding_balance))}</b>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="admin-empty-inline">
                  <Activity size={17} />
                  <span>No positive outstanding balances.</span>
                </div>
              )}
              <p className="admin-contract-note">
                The backend outstanding list includes positive balances only. Negative balances
                represent patient credit.
              </p>
            </section>
          </div>
          <div className="admin-dashboard-footer">
            <span>
              <Building2 size={15} /> Central admin view · all configured clinics
            </span>
            <Link to="/admin/patients">
              Browse patient directory <ArrowRight size={14} />
            </Link>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
