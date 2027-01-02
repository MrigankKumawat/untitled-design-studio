import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  Banknote,
  CalendarDays,
  Check,
  CircleAlert,
  CreditCard,
  MapPin,
  Plus,
  Search,
  Users,
} from "lucide-react";

import { ClinicWorkspaceLayout } from "../components/ClinicWorkspaceLayout";

const activityItems = [
  {
    id: "PT-0248",
    name: "Asha Sharma",
    detail: "10:30 AM · IFT + exercise",
    amount: 500,
    payment: "Paid online",
    kind: "online",
  },
  {
    id: "PT-0182",
    name: "Rahul Mehta",
    detail: "10:00 AM · Manual therapy",
    amount: 800,
    payment: "Due",
    kind: "due",
  },
  {
    id: "PT-0108",
    name: "Meera Iyer",
    detail: "8:30 AM · Knee rehab",
    amount: 700,
    payment: "Paid cash",
    kind: "cash",
  },
] as const;

function formatRupees(amount: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
}

export function TodayPage() {
  const [today, setToday] = useState("Today");

  useEffect(() => {
    setToday(
      new Intl.DateTimeFormat("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }).format(new Date()),
    );
  }, []);

  return (
    <ClinicWorkspaceLayout activeTab="today">
      <section className="welcome-block" aria-labelledby="welcome-title">
        <p className="eyebrow">
          <MapPin size={13} aria-hidden="true" /> ANDHERI CLINIC{" "}
          <span className="eyebrow-divider">·</span> STAFF WORKSPACE
        </p>
        <h1 id="welcome-title">Good morning, Priya</h1>
        <p className="welcome-date">
          <CalendarDays size={14} aria-hidden="true" /> {today}
        </p>
      </section>

      <section className="collection-card" id="collection-panel" aria-labelledby="collection-title">
        <div className="collection-header">
          <div>
            <p className="collection-kicker">ANDHERI CLINIC</p>
            <h2 id="collection-title">Today&apos;s collection</h2>
          </div>
          <span className="today-chip">Today</span>
        </div>
        <p className="collection-total">₹5,600</p>
        <div className="collection-breakdown">
          <div className="collection-method">
            <span>
              <Banknote size={14} aria-hidden="true" /> Cash
            </span>
            <strong>₹3,200</strong>
          </div>
          <div className="collection-method">
            <span>
              <CreditCard size={14} aria-hidden="true" /> Online
            </span>
            <strong>₹2,400</strong>
          </div>
        </div>
        <div className="collection-footnote">Sample amounts for this preview</div>
      </section>

      <div className="quick-actions">
        <Link className="action-button action-primary" to="/patients/new">
          <Plus size={17} aria-hidden="true" /> Add patient
        </Link>
        <Link className="action-button action-secondary" to="/patients">
          <Search size={16} aria-hidden="true" /> Find patient
        </Link>
      </div>

      <section className="metrics-grid" aria-label="Today's clinic activity">
        <MetricTile value="12" label="Sessions" note="today" icon={<Activity size={15} />} />
        <MetricTile value="10" label="Patients" note="treated" icon={<Users size={15} />} />
        <MetricTile value="2" label="New" note="patients" icon={<Plus size={15} />} />
      </section>

      <section className="activity-section" aria-labelledby="activity-title">
        <div className="section-heading">
          <div>
            <p className="section-kicker">YOUR CLINIC, AT A GLANCE</p>
            <h2 id="activity-title">Today&apos;s activity</h2>
          </div>
          <span className="activity-count">3 visits</span>
        </div>
        <div className="activity-card">
          {activityItems.map((item) => (
            <article className="activity-row" key={item.name}>
              <div className="activity-person">
                <div className={`patient-avatar avatar-${item.kind}`} aria-hidden="true">
                  {item.name
                    .split(" ")
                    .map((part) => part.charAt(0))
                    .join("")}
                </div>
                <div className="activity-copy">
                  <h3>{item.name}</h3>
                  <p>{item.detail}</p>
                </div>
              </div>
              <div className="activity-payment">
                <strong>{formatRupees(item.amount)}</strong>
                <span className={`payment-status status-${item.kind}`}>
                  {item.kind === "due" ? (
                    <CircleAlert size={12} aria-hidden="true" />
                  ) : (
                    <Check size={12} aria-hidden="true" />
                  )}
                  {item.payment}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>
      <p className="preview-note">
        <span className="preview-note-dot" aria-hidden="true" /> Sample clinic data. Changes in this
        preview reset when you refresh.
      </p>
    </ClinicWorkspaceLayout>
  );
}

function MetricTile({
  value,
  label,
  note,
  icon,
}: {
  value: string;
  label: string;
  note: string;
  icon: React.ReactNode;
}) {
  return (
    <article className="metric-tile">
      <div className="metric-icon" aria-hidden="true">
        {icon}
      </div>
      <strong>{value}</strong>
      <span>{label}</span>
      <small>{note}</small>
    </article>
  );
}
