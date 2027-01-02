import { Link } from "@tanstack/react-router";
import { CircleDollarSign } from "lucide-react";
import { AdminLayout } from "../components/AdminLayout";
import { AdminPageHeading } from "../components/AdminDisplay";
import { AdminQueryError, AdminQueryLoading } from "../components/AdminQueryState";
import { useAdminClinics, useAdminOutstandingPayments } from "../admin-api";
import { formatAdminRupees } from "../data";

export function OutstandingPaymentsPage() {
  const balances = useAdminOutstandingPayments();
  const clinics = useAdminClinics();
  const error = balances.error ?? clinics.error;
  const retry = () => void Promise.all([balances.refetch(), clinics.refetch()]);
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="PATIENT BALANCES"
        title="Outstanding payments"
        description="Positive balances based on completed treatment charges less patient-level payments."
      />
      {error ? (
        <AdminQueryError
          message={
            error instanceof Error ? error.message : "Outstanding payment data is unavailable."
          }
          retry={retry}
        />
      ) : balances.isLoading || clinics.isLoading ? (
        <AdminQueryLoading>Loading outstanding payments…</AdminQueryLoading>
      ) : (
        <>
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <p className="admin-eyebrow">LIVE BACKEND DATA</p>
                <h2>{balances.data?.length ?? 0} patients with an outstanding balance</h2>
              </div>
            </div>
            {balances.data?.length ? (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Clinic</th>
                      <th>Outstanding balance</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {balances.data.map((row) => {
                      const clinic = clinics.data?.find((item) => item.id === row.clinic_id);
                      return (
                        <tr key={row.patient_id}>
                          <td>
                            <Link
                              className="admin-table-primary"
                              to="/patients/$patientId"
                              params={{ patientId: String(row.patient_id) }}
                            >
                              {row.patient_name}
                              <small>ID {row.patient_id}</small>
                            </Link>
                          </td>
                          <td>{clinic?.clinic_name ?? `Clinic ${row.clinic_id}`}</td>
                          <td>
                            <strong className="admin-balance-positive">
                              {formatAdminRupees(Number(row.outstanding_balance))}
                            </strong>
                          </td>
                          <td>
                            <Link
                              to="/patients/$patientId"
                              params={{ patientId: String(row.patient_id) }}
                              className="admin-row-link"
                            >
                              Patient profile
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="admin-empty-state">
                <CircleDollarSign />
                <h2>No positive balances</h2>
                <p>There are no patients with an outstanding balance.</p>
              </div>
            )}
            <p className="admin-contract-note">
              The backend returns positive balances only. Negative balances represent patient
              credit. Scheduled and cancelled session charges are excluded.
            </p>
          </section>
        </>
      )}
    </AdminLayout>
  );
}
