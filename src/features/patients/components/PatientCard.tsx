import { Link } from "@tanstack/react-router";
import { ChevronRight, MapPin } from "lucide-react";

import type { Patient } from "../data";

function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
}

export function PatientCard({ patient }: { patient: Patient }) {
  const balanceLabel =
    patient.balance === null
      ? "Balance unavailable"
      : patient.balance === 0
        ? "Paid in full"
        : `${formatRupees(patient.balance)} due`;
  const balanceClass =
    patient.balance === null
      ? "patient-status-new"
      : patient.balance === 0
        ? "patient-status-paid"
        : "patient-status-due";

  return (
    <Link
      className="patient-card patient-card-link"
      to="/patients/$patientId"
      params={{ patientId: patient.id }}
      aria-label={`Open ${patient.name}'s profile`}
    >
      <div className="patient-card-main">
        <div className="patient-avatar avatar-patient" aria-hidden="true">
          {patient.name
            .split(" ")
            .map((part) => part.charAt(0))
            .join("")}
        </div>
        <div className="patient-card-copy">
          <h3>{patient.name}</h3>
          <p>
            {patient.id} <span aria-hidden="true">·</span> {patient.mobile}
          </p>
          <span className="patient-clinic-label">
            <MapPin size={11} aria-hidden="true" /> {patient.clinic}
          </span>
        </div>
      </div>
      <div className="patient-card-side">
        <span className={`patient-status ${balanceClass}`}>{balanceLabel}</span>
        <ChevronRight size={17} aria-hidden="true" />
      </div>
    </Link>
  );
}
