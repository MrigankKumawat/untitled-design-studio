import { Link } from "@tanstack/react-router";
import { Activity, CalendarDays, CreditCard, Stethoscope, Users } from "lucide-react";
import type { ReactNode } from "react";
import "../patient-management.css";

type WorkspaceTab = "today" | "patients" | "treatments" | "payments" | "collections";

export function ClinicWorkspaceLayout({
  children,
  activeTab,
}: {
  children: ReactNode;
  activeTab: WorkspaceTab;
}) {
  return (
    <div className="app-shell">
      <header className="app-brandbar">
        <div className="brand-lockup">
          <div className="brand-symbol" aria-hidden="true">
            <Activity size={19} strokeWidth={2.2} />
          </div>
          <div>
            <div className="brand-name">PhysioFlow</div>
            <div className="brand-caption">CLINIC WORKSPACE</div>
          </div>
        </div>
        <span className="demo-pill">DEMO PREVIEW</span>
      </header>
      <main className="app-content">{children}</main>
      <nav className="bottom-navigation" aria-label="Clinic navigation">
        <Link
          className={`nav-item ${activeTab === "today" ? "nav-item-active" : ""}`}
          to="/"
          aria-current={activeTab === "today" ? "page" : undefined}
        >
          <Activity size={19} aria-hidden="true" />
          <span>Today</span>
        </Link>
        <Link
          className={`nav-item ${activeTab === "patients" ? "nav-item-active" : ""}`}
          to="/patients"
          aria-current={activeTab === "patients" ? "page" : undefined}
        >
          <Users size={19} aria-hidden="true" />
          <span>Patients</span>
        </Link>
        <Link
          className={`nav-item ${activeTab === "treatments" ? "nav-item-active" : ""}`}
          to="/treatments"
          aria-current={activeTab === "treatments" ? "page" : undefined}
        >
          <Stethoscope size={19} aria-hidden="true" />
          <span>Treatments</span>
        </Link>
        <Link
          className={`nav-item ${activeTab === "payments" ? "nav-item-active" : ""}`}
          to="/payments"
          aria-current={activeTab === "payments" ? "page" : undefined}
        >
          <CreditCard size={19} aria-hidden="true" />
          <span>Payments</span>
        </Link>
        <Link
          className={`nav-item ${activeTab === "collections" ? "nav-item-active" : ""}`}
          to="/collections"
          aria-current={activeTab === "collections" ? "page" : undefined}
        >
          <CalendarDays size={19} aria-hidden="true" />
          <span>Collection</span>
        </Link>
      </nav>
    </div>
  );
}
