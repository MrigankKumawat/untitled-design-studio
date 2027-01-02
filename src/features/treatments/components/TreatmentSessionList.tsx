import { Link } from "@tanstack/react-router";
import { CalendarDays, Stethoscope } from "lucide-react";

import type { Patient } from "../../patients/data";
import type { TreatmentSession } from "../types";

function formatDate(value: string): string {
  const parts = value.split("-").map(Number);
  const year = parts[0] ?? 1970;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function formatCharge(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount)}`;
}

export function TreatmentSessionList({
  sessions,
  patients,
  emptyTitle = "No treatment sessions yet",
  emptyMessage = "Recorded sessions will appear here.",
}: {
  sessions: readonly TreatmentSession[];
  patients: readonly Patient[];
  emptyTitle?: string;
  emptyMessage?: string;
}) {
  if (sessions.length === 0) {
    return (
      <div className="treatment-empty-state" role="status">
        <div className="profile-empty-icon">
          <CalendarDays size={18} aria-hidden="true" />
        </div>
        <h3>{emptyTitle}</h3>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <ul className="treatment-session-list">
      {sessions.map((session) => {
        const patient = patients.find((item) => item.id === session.patient);
        return (
          <li className="treatment-session-card" key={session.id}>
            <div className="treatment-session-main">
              <div className="treatment-session-icon">
                <Stethoscope size={16} aria-hidden="true" />
              </div>
              <div className="treatment-session-copy">
                <h3>{session.description.trim() || "Treatment session"}</h3>
                <p>
                  <CalendarDays size={13} aria-hidden="true" /> {formatDate(session.treatment_date)}
                  {patient && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <Link to="/patients/$patientId" params={{ patientId: patient.id }}>
                        {patient.name}
                      </Link>
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="treatment-session-meta">
              <span className={`treatment-status treatment-status-${session.status}`}>
                {session.status}
              </span>
              <strong>{formatCharge(session.session_charge)}</strong>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
