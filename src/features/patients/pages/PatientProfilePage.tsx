import { Link, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  CreditCard,
  MapPin,
  Phone,
  Stethoscope,
  Users,
  WalletCards,
} from "lucide-react";

import { ClinicWorkspaceLayout } from "../components/ClinicWorkspaceLayout";
import { usePatientPreview } from "../use-patient-preview";
import { getPatientTreatmentSessions } from "../../treatments/data";
import { useTreatments } from "../../treatments/use-treatments";
import { TreatmentSessionList } from "../../treatments/components/TreatmentSessionList";
import {
  calculatePatientOutstandingBalance,
  calculatePatientTotalPaid,
  getPatientPayments,
} from "../../payments/data";
import { PaymentList } from "../../payments/components/PaymentList";
import { usePayments } from "../../payments/use-payments";

function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
}

export function PatientProfilePage() {
  const { patientId } = useParams({ from: "/patients/$patientId" });
  const { patients } = usePatientPreview();
  const { sessions } = useTreatments();
  const { payments } = usePayments();
  const patient = patients.find((item) => item.id === patientId);

  if (!patient) {
    return (
      <ClinicWorkspaceLayout activeTab="patients">
        <section className="patient-empty-state" role="status">
          <div className="empty-search-icon">
            <Users size={21} aria-hidden="true" />
          </div>
          <h1>Patient not found</h1>
          <p>This patient is not available in the current preview.</p>
          <Link className="action-button action-primary" to="/patients">
            Back to patients
          </Link>
        </section>
      </ClinicWorkspaceLayout>
    );
  }

  const balance = calculatePatientOutstandingBalance(sessions, payments, patient.id);
  const patientPayments = getPatientPayments(payments, patient.id);

  return (
    <ClinicWorkspaceLayout activeTab="patients">
      <Link className="back-link" to="/patients">
        <ArrowLeft size={16} aria-hidden="true" /> Back to patients
      </Link>
      <section className="profile-heading" aria-labelledby="patient-profile-title">
        <div className="profile-heading-main">
          <div className="patient-avatar profile-avatar" aria-hidden="true">
            {patient.name
              .split(" ")
              .map((part) => part.charAt(0))
              .join("")}
          </div>
          <div>
            <p className="eyebrow">
              <span className="eyebrow-divider">PATIENT PROFILE</span>
            </p>
            <h1 id="patient-profile-title">{patient.name}</h1>
            <p className="profile-id">{patient.id}</p>
          </div>
        </div>
        <div className="profile-contact">
          <a href={`tel:${patient.mobile.replace(/[^+\d]/g, "")}`}>
            <Phone size={15} aria-hidden="true" /> {patient.mobile}
          </a>
          <span>
            <MapPin size={15} aria-hidden="true" /> {patient.clinic}
          </span>
        </div>
      </section>

      <section className="profile-balance-card" aria-labelledby="balance-title">
        <div className="profile-card-icon">
          <WalletCards size={18} aria-hidden="true" />
        </div>
        <div>
          <p className="profile-section-kicker">ACCOUNT SUMMARY</p>
          <h2 id="balance-title">{balance < 0 ? "Patient credit" : "Outstanding balance"}</h2>
          <p className="profile-muted">Completed session charges minus patient-level payments</p>
        </div>
        <strong className="profile-balance-value">{formatRupees(Math.abs(balance))}</strong>
      </section>

      <section className="profile-info-card" aria-labelledby="contact-title">
        <div className="profile-section-heading">
          <div>
            <p className="profile-section-kicker">PATIENT RECORD</p>
            <h2 id="contact-title">Contact and clinic</h2>
          </div>
        </div>
        <dl className="profile-details">
          <div>
            <dt>
              <Phone size={14} aria-hidden="true" /> Mobile number
            </dt>
            <dd>
              <a href={`tel:${patient.mobile.replace(/[^+\d]/g, "")}`}>{patient.mobile}</a>
            </dd>
          </div>
          <div>
            <dt>
              <MapPin size={14} aria-hidden="true" /> Address
            </dt>
            <dd>{patient.address.trim() || "No address on file"}</dd>
          </div>
          <div>
            <dt>
              <MapPin size={14} aria-hidden="true" /> Clinic
            </dt>
            <dd>{patient.clinic}</dd>
          </div>
        </dl>
      </section>

      <section className="profile-history-card" aria-labelledby="treatment-history-title">
        <div className="profile-section-heading">
          <div>
            <p className="profile-section-kicker">CARE RECORD</p>
            <h2 id="treatment-history-title">Treatment history</h2>
          </div>
          <Stethoscope size={18} aria-hidden="true" />
        </div>
        <Link className="action-button action-secondary treatment-add-link" to="/treatments/new">
          <Stethoscope size={15} aria-hidden="true" /> Add treatment session
        </Link>
        <TreatmentSessionList
          sessions={getPatientTreatmentSessions(sessions, patient.id)}
          patients={patients}
          emptyTitle="No treatment sessions yet"
          emptyMessage="Sessions recorded for this patient will appear here."
        />
      </section>

      <section className="profile-history-card" aria-labelledby="payment-history-title">
        <div className="profile-section-heading">
          <div>
            <p className="profile-section-kicker">ACCOUNT RECORD</p>
            <h2 id="payment-history-title">Payment history</h2>
          </div>
          <CreditCard size={18} aria-hidden="true" />
        </div>
        <p className="profile-muted payment-total-paid">
          Total recorded payments:{" "}
          <strong>{formatRupees(calculatePatientTotalPaid(payments, patient.id))}</strong>
        </p>
        <Link className="action-button action-secondary treatment-add-link" to="/payments/new">
          <CreditCard size={15} aria-hidden="true" /> Record payment
        </Link>
        <PaymentList
          payments={patientPayments}
          patients={patients}
          emptyTitle="No payment transactions yet"
          emptyMessage="Payments recorded for this patient will appear here."
        />
      </section>
      <p className="preview-note">
        <span className="preview-note-dot" aria-hidden="true" /> This profile uses local preview
        data. It resets when the app session is refreshed.
      </p>
    </ClinicWorkspaceLayout>
  );
}
