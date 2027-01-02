import { Link } from "@tanstack/react-router";
import { CircleDollarSign } from "lucide-react";
import { AdminLayout } from "../components/AdminLayout";
import { AdminPageHeading } from "../components/AdminDisplay";
import { adminPreviewClinics, formatAdminRupees, getOutstandingPatients } from "../data";
import { usePatientPreview } from "../../patients/use-patient-preview";
import { usePayments } from "../../payments/use-payments";
import { useTreatments } from "../../treatments/use-treatments";

export function OutstandingPaymentsPage() {
  const { patients } = usePatientPreview();
  const { payments } = usePayments();
  const { sessions } = useTreatments();
  const rows = getOutstandingPatients(adminPreviewClinics, patients, sessions, payments);
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="PATIENT BALANCES"
        title="Outstanding payments"
        description="Positive balances based on completed treatment charges less patient-level payments."
      />
      <div className="admin-preview-notice">
        <strong>Backend rule</strong>
        <span>
          Only positive outstanding balances are returned by this endpoint. Negative balances are
          patient credit and are not listed here.
        </span>
      </div>
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="admin-eyebrow">AVAILABLE PREVIEW RECORDS</p>
            <h2>{rows.length} patients with an outstanding balance</h2>
          </div>
        </div>
        {rows.length ? (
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
                {rows.map(({ patient, clinic, outstanding_balance }) => (
                  <tr key={patient.id}>
                    <td>
                      <Link
                        className="admin-table-primary"
                        to="/patients/$patientId"
                        params={{ patientId: patient.id }}
                      >
                        {patient.name}
                        <small>
                          {patient.id} · {patient.mobile}
                        </small>
                      </Link>
                    </td>
                    <td>{clinic?.clinic_name ?? patient.clinic}</td>
                    <td>
                      <strong className="admin-balance-positive">
                        {formatAdminRupees(outstanding_balance)}
                      </strong>
                    </td>
                    <td>
                      <Link
                        to="/patients/$patientId"
                        params={{ patientId: patient.id }}
                        className="admin-row-link"
                      >
                        Patient profile
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty-state">
            <CircleDollarSign />
            <h2>No positive balances in preview</h2>
            <p>
              No available patient has completed treatment charges exceeding patient-level payments.
            </p>
          </div>
        )}
        <p className="admin-contract-note">
          Scheduled and cancelled session charges are excluded. Payments are not allocated to
          individual sessions.
        </p>
      </section>
    </AdminLayout>
  );
}
