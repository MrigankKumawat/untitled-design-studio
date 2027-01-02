import { Link } from "@tanstack/react-router";
import { ArrowRight, Building2, MapPin, Plus, Users } from "lucide-react";
import { useState } from "react";
import { AdminLayout } from "../../admin/components/AdminLayout";
import { AdminPageHeading } from "../../admin/components/AdminDisplay";
import { AdminQueryError, AdminQueryLoading } from "../../admin/components/AdminQueryState";
import { useAdminClinics, useAdminClinicPerformance, useCreateClinic } from "../../admin/admin-api";
import { ClinicEditorForm } from "../components/ClinicEditorForm";

export function ClinicListPage() {
  const [isAddingClinic, setIsAddingClinic] = useState(false);
  const createClinic = useCreateClinic();
  const clinics = useAdminClinics();
  const performance = useAdminClinicPerformance();
  const error = clinics.error ?? performance.error;
  const retry = () => void Promise.all([clinics.refetch(), performance.refetch()]);
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="NETWORK DIRECTORY"
        title="Clinics"
        description="Clinic records and operational summaries from Django."
        action={
          <button
            className="admin-primary-button"
            type="button"
            onClick={() => setIsAddingClinic((open) => !open)}
          >
            <Plus size={15} /> Add Clinic
          </button>
        }
      />
      {isAddingClinic && (
        <section
          className="admin-panel admin-clinic-editor-panel"
          aria-labelledby="add-clinic-title"
        >
          <div className="admin-panel-heading">
            <div>
              <p className="admin-eyebrow">CLINIC MANAGEMENT</p>
              <h2 id="add-clinic-title">Add Clinic</h2>
            </div>
          </div>
          <ClinicEditorForm
            submitLabel="Create clinic"
            onCancel={() => setIsAddingClinic(false)}
            onSave={async (values) => {
              await createClinic.mutateAsync(values);
              setIsAddingClinic(false);
            }}
          />
        </section>
      )}
      {error ? (
        <AdminQueryError
          message={error instanceof Error ? error.message : "Clinic data is unavailable."}
          retry={retry}
        />
      ) : clinics.isLoading || performance.isLoading ? (
        <AdminQueryLoading>Loading clinics…</AdminQueryLoading>
      ) : clinics.data?.length ? (
        <section className="admin-clinic-grid" aria-label="Clinic directory">
          {clinics.data.map((clinic) => {
            const metrics = performance.data?.find((item) => item.clinic_id === clinic.id);
            return (
              <article className="admin-clinic-card" key={clinic.id}>
                <div className="admin-clinic-card-top">
                  <span className="admin-clinic-avatar">
                    <Building2 size={19} />
                  </span>
                  <span
                    className={`admin-active-badge ${clinic.is_active ? "" : "admin-active-badge-inactive"}`}
                  >
                    <i />
                    {clinic.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
                <h2>{clinic.clinic_name}</h2>
                <p className="admin-clinic-address">
                  <MapPin size={14} />
                  {clinic.address || "No address provided"}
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
      ) : (
        <div className="admin-empty-state">
          <Building2 />
          <h2>No clinic records available</h2>
          <p>The backend clinic list is empty.</p>
        </div>
      )}
    </AdminLayout>
  );
}
