import { Link } from "@tanstack/react-router";
import { ChevronRight, MapPin } from "lucide-react";

import type { Patient } from "../data";

export function PatientCard({ patient }: { patient: Patient }) {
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
        <ChevronRight size={17} aria-hidden="true" />
      </div>
    </Link>
  );
}
