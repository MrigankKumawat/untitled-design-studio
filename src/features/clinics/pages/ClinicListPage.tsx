import { Link } from "@tanstack/react-router";
import { ArrowRight, Building2, MapPin, Users } from "lucide-react";
import { AdminLayout } from "../../admin/components/AdminLayout";
import { AdminPageHeading } from "../../admin/components/AdminDisplay";
import { adminPreviewClinics, getClinicPerformance } from "../../admin/data";
import { usePatientPreview } from "../../patients/use-patient-preview";
import { usePayments } from "../../payments/use-payments";
import { useTreatments } from "../../treatments/use-treatments";

export function ClinicListPage() {
  const { patients } = usePatientPreview();
  const { payments } = usePayments();
  const { sessions } = useTreatments();
  const performance = getClinicPerformance(adminPreviewClinics, patients, sessions, payments);
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="NETWORK DIRECTORY"
        title="Clinics"
        description="Clinic records and available operational summaries."
      />
      <div className="admin-preview-notice">
        <strong>Preview coverage</strong>
        <span>
          The network is scoped to six clinics; only Andheri has a named clinic record in this local
          sample.
        </span>
      </div>
      <section className="admin-clinic-grid" aria-label="Clinic directory">
        {adminPreviewClinics.map((clinic) => {
          const metrics = performance.find((item) => item.clinic_id === clinic.id);
          return (
            <article className="admin-clinic-card" key={clinic.id}>
              <div className="admin-clinic-card-top">
                <span className="admin-clinic-avatar">
                  <Building2 size={19} />
                </span>
                <span className="admin-active-badge">
                  <i />
                  {clinic.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              <h2>{clinic.clinic_name}</h2>
              <p className="admin-clinic-address">
                <MapPin size={14} />
                {clinic.address || "Address not included in this preview"}
              </p>
              <div className="admin-clinic-card-stats">
                <span>
                  <Users size={14} />
                  {metrics?.total_patients ?? 0} patients
                </span>
                <span>{metrics?.total_sessions ?? 0} completed sessions</span>
              </div>
              <Link
                to="/admin/clinics/$clinicId"
                params={{ clinicId: String(clinic.id) }}
                className="admin-clinic-open"
              >
                View clinic details <ArrowRight size={15} />
              </Link>
            </article>
          );
        })}
      </section>
      {!adminPreviewClinics.length && (
        <div className="admin-empty-state">
          <Building2 />
          <h2>No clinic records available</h2>
          <p>Clinic records will appear here when included in the preview data.</p>
        </div>
      )}
    </AdminLayout>
  );
}
