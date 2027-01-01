import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  CreditCard,
  MapPin,
  Plus,
  Search,
  Users,
  WalletCards,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import {
  initialPatients,
  nextPatientId,
  searchPatients,
  type Patient,
} from "@/lib/patient-preview";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Today — PhysioFlow" },
      {
        name: "description",
        content: "The Andheri clinic's daily workspace for collections and patients.",
      },
      { property: "og:title", content: "Today — PhysioFlow" },
      {
        property: "og:description",
        content: "The Andheri clinic's daily workspace for collections and patients.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Screen = "today" | "patients" | "add";
type NavigationTab = "today" | "patients" | "collection";

const activityItems = [
  {
    name: "Asha Sharma",
    detail: "10:30 AM · IFT + exercise",
    amount: 500,
    payment: "Paid online",
    kind: "online",
  },
  {
    name: "Rahul Mehta",
    detail: "10:00 AM · Manual therapy",
    amount: 800,
    payment: "Due",
    kind: "due",
  },
  {
    name: "Meera Iyer",
    detail: "8:30 AM · Knee rehab",
    amount: 700,
    payment: "Paid cash",
    kind: "cash",
  },
] as const;

function formatRupees(amount: number) {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount)}`;
}

function Index() {
  const [screen, setScreen] = useState<Screen>("today");
  const [activeTab, setActiveTab] = useState<NavigationTab>("today");
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [searchQuery, setSearchQuery] = useState("");
  const [savedPatientName, setSavedPatientName] = useState<string | null>(null);
  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  useEffect(() => {
    if (activeTab === "collection" && screen === "today") {
      document.getElementById("collection-panel")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeTab, screen]);

  const openToday = () => {
    setScreen("today");
    setActiveTab("today");
    setSavedPatientName(null);
  };

  const openPatients = () => {
    setScreen("patients");
    setActiveTab("patients");
    setSavedPatientName(null);
  };

  const openAddPatient = () => {
    setScreen("add");
    setActiveTab("patients");
    setSavedPatientName(null);
  };

  const selectTab = (tab: NavigationTab) => {
    if (tab === "today") {
      openToday();
      return;
    }
    if (tab === "patients") {
      openPatients();
      return;
    }
    setScreen("today");
    setActiveTab("collection");
  };

  const savePatient = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("fullName") ?? "").trim();
    const mobile = String(formData.get("mobile") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim();

    if (!name || !mobile) return;

    const patient: Patient = {
      id: nextPatientId(patients),
      name,
      mobile,
      address,
      clinic: "Andheri clinic",
      balance: null,
    };

    setPatients((current) => [patient, ...current]);
    setSearchQuery(name);
    setSavedPatientName(name);
    setScreen("patients");
    setActiveTab("patients");
  };

  const filteredPatients = searchPatients(patients, searchQuery);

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

      <main className="app-content">
        {screen === "today" && (
          <TodayScreen
            today={today}
            onAddPatient={openAddPatient}
            onFindPatient={openPatients}
          />
        )}
        {screen === "patients" && (
          <FindPatientScreen
            patients={filteredPatients}
            searchQuery={searchQuery}
            savedPatientName={savedPatientName}
            onSearch={setSearchQuery}
            onAddPatient={openAddPatient}
          />
        )}
        {screen === "add" && (
          <AddPatientScreen onBack={openPatients} onSubmit={savePatient} />
        )}
      </main>

      <BottomNavigation active={activeTab} onSelect={selectTab} />
    </div>
  );
}

function TodayScreen({
  today,
  onAddPatient,
  onFindPatient,
}: {
  today: string;
  onAddPatient: () => void;
  onFindPatient: () => void;
}) {
  return (
    <>
      <section className="welcome-block" aria-labelledby="welcome-title">
        <p className="eyebrow">
          <MapPin size={13} aria-hidden="true" />
          ANDHERI CLINIC <span className="eyebrow-divider">·</span> STAFF WORKSPACE
        </p>
        <h1 id="welcome-title">Good morning, Priya</h1>
        <p className="welcome-date">
          <CalendarDays size={14} aria-hidden="true" />
          {today}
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
            <span><Banknote size={14} aria-hidden="true" /> Cash</span>
            <strong>₹3,200</strong>
          </div>
          <div className="collection-method">
            <span><CreditCard size={14} aria-hidden="true" /> Online</span>
            <strong>₹2,400</strong>
          </div>
        </div>
        <div className="collection-footnote">Sample amounts for this preview</div>
      </section>

      <div className="quick-actions">
        <button className="action-button action-primary" onClick={onAddPatient} type="button">
          <Plus size={17} strokeWidth={2.3} aria-hidden="true" />
          Add patient
        </button>
        <button className="action-button action-secondary" onClick={onFindPatient} type="button">
          <Search size={16} aria-hidden="true" />
          Find patient
        </button>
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
                  {item.name.split(" ").map((part) => part.charAt(0)).join("")}
                </div>
                <div className="activity-copy">
                  <h3>{item.name}</h3>
                  <p>{item.detail}</p>
                </div>
              </div>
              <div className="activity-payment">
                <strong>{formatRupees(item.amount)}</strong>
                <span className={`payment-status status-${item.kind}`}>
                  {item.kind === "due" ? <CircleAlert size={12} /> : <Check size={12} />}
                  {item.payment}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <p className="preview-note">
        <span className="preview-note-dot" aria-hidden="true" />
        Sample clinic data. Changes in this preview reset when you refresh.
      </p>
    </>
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
      <div className="metric-icon" aria-hidden="true">{icon}</div>
      <strong>{value}</strong>
      <span>{label}</span>
      <small>{note}</small>
    </article>
  );
}

function FindPatientScreen({
  patients,
  searchQuery,
  savedPatientName,
  onSearch,
  onAddPatient,
}: {
  patients: Patient[];
  searchQuery: string;
  savedPatientName: string | null;
  onSearch: (value: string) => void;
  onAddPatient: () => void;
}) {
  return (
    <>
      <section className="page-intro" aria-labelledby="patients-title">
        <p className="eyebrow">
          <Users size={13} aria-hidden="true" />
          PATIENTS <span className="eyebrow-divider">·</span> ANDHERI CLINIC
        </p>
        <div className="page-title-row">
          <div>
            <h1 id="patients-title">Find a patient</h1>
            <p>Search your clinic&apos;s patient records.</p>
          </div>
          <button className="round-add-button" type="button" onClick={onAddPatient} aria-label="Add new patient">
            <Plus size={20} aria-hidden="true" />
          </button>
        </div>
      </section>

      {savedPatientName && (
        <div className="success-banner" role="status">
          <span className="success-icon"><Check size={15} aria-hidden="true" /></span>
          <span><strong>{savedPatientName}</strong> added to this preview.</span>
        </div>
      )}

      <label className="search-box">
        <Search size={18} aria-hidden="true" />
        <span className="sr-only">Search patients by name or mobile number</span>
        <input
          aria-label="Search patients by name or mobile number"
          autoComplete="off"
          onChange={(event) => onSearch(event.currentTarget.value)}
          placeholder="Search name or mobile number"
          type="search"
          value={searchQuery}
        />
        {searchQuery && (
          <button
            className="clear-search"
            type="button"
            onClick={() => onSearch("")}
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </label>

      <div className="list-heading">
        <div>
          <h2>{searchQuery.trim() ? "Search results" : "Patients at Andheri"}</h2>
          <p>{patients.length} {patients.length === 1 ? "record" : "records"} in this preview</p>
        </div>
        <span className="clinic-filter"><MapPin size={12} aria-hidden="true" /> Andheri</span>
      </div>

      {patients.length > 0 ? (
        <div className="patient-list">
          {patients.map((patient) => <PatientCard key={patient.id} patient={patient} />)}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-search-icon"><Search size={22} aria-hidden="true" /></div>
          <h2>No matching patients</h2>
          <p>Try a different name or mobile number, or add a new patient to this preview.</p>
          <button className="action-button action-primary" type="button" onClick={onAddPatient}>
            <Plus size={16} aria-hidden="true" />
            Add new patient
          </button>
        </div>
      )}

      <p className="list-footnote">
        Patient information shown here is sample data for Andheri clinic.
      </p>
    </>
  );
}

function PatientCard({ patient }: { patient: Patient }) {
  const status = patient.balance === null
    ? "New record"
    : patient.balance === 0
      ? "Paid in full"
      : `${formatRupees(patient.balance)} due`;
  const statusClass = patient.balance === null ? "patient-status-new" : patient.balance === 0 ? "patient-status-paid" : "patient-status-due";

  return (
    <article className="patient-card">
      <div className="patient-card-main">
        <div className="patient-avatar avatar-patient" aria-hidden="true">
          {patient.name.split(" ").map((part) => part.charAt(0)).join("")}
        </div>
        <div className="patient-card-copy">
          <h3>{patient.name}</h3>
          <p>{patient.id} <span>·</span> {patient.mobile}</p>
          <span className="patient-clinic-label">Andheri clinic</span>
        </div>
      </div>
      <span className={`patient-status ${statusClass}`}>{status}</span>
    </article>
  );
}

function AddPatientScreen({
  onBack,
  onSubmit,
}: {
  onBack: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <>
      <button className="back-link" type="button" onClick={onBack}>
        <ArrowLeft size={16} aria-hidden="true" />
        Back to patients
      </button>
      <section className="page-intro add-page-intro" aria-labelledby="add-patient-title">
        <p className="eyebrow">
          <Users size={13} aria-hidden="true" />
          PATIENTS <span className="eyebrow-divider">·</span> NEW RECORD
        </p>
        <h1 id="add-patient-title">Add patient</h1>
        <p>Create a patient record for your clinic.</p>
      </section>

      <form className="patient-form" onSubmit={onSubmit}>
        <div className="form-section-title">
          <div className="form-section-icon"><Users size={16} aria-hidden="true" /></div>
          <div>
            <h2>Patient information</h2>
            <p>Fields marked with * are required</p>
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="full-name">Full name <span>*</span></label>
          <input
            autoComplete="name"
            id="full-name"
            maxLength={100}
            name="fullName"
            placeholder="Enter patient name"
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="mobile-number">Mobile number <span>*</span></label>
          <input
            autoComplete="tel"
            id="mobile-number"
            name="mobile"
            placeholder="+91 98765 43210"
            required
            type="tel"
          />
          <p className="field-hint">Use the number the patient can be reached on.</p>
        </div>

        <div className="form-field">
          <label htmlFor="patient-address">Address <span className="optional-label">Optional</span></label>
          <textarea
            autoComplete="street-address"
            id="patient-address"
            maxLength={300}
            name="address"
            placeholder="Enter patient address"
            rows={3}
          />
        </div>

        <div className="form-field clinic-field">
          <span className="field-label">Assigned clinic</span>
          <div className="clinic-assignment">
            <span className="clinic-assignment-icon"><MapPin size={16} aria-hidden="true" /></span>
            <span><strong>Andheri clinic</strong><small>Assigned to this clinic device</small></span>
            <Check className="clinic-assignment-check" size={17} aria-hidden="true" />
          </div>
        </div>

        <div className="form-note">
          <WalletCards size={16} aria-hidden="true" />
          <p>This preview adds the record to the current screen only. It is not sent to a clinic system.</p>
        </div>

        <button className="action-button action-primary save-patient-button" type="submit">
          Save patient
          <ArrowRight size={17} aria-hidden="true" />
        </button>
        <button className="cancel-button" type="button" onClick={onBack}>Cancel</button>
      </form>
    </>
  );
}

function BottomNavigation({
  active,
  onSelect,
}: {
  active: NavigationTab;
  onSelect: (tab: NavigationTab) => void;
}) {
  return (
    <nav className="bottom-navigation" aria-label="Clinic navigation">
      <button
        className={`nav-item ${active === "today" ? "nav-item-active" : ""}`}
        type="button"
        onClick={() => onSelect("today")}
        aria-current={active === "today" ? "page" : false}
      >
        <Activity size={19} aria-hidden="true" />
        <span>Today</span>
      </button>
      <button
        className={`nav-item ${active === "patients" ? "nav-item-active" : ""}`}
        type="button"
        onClick={() => onSelect("patients")}
        aria-current={active === "patients" ? "page" : false}
      >
        <Users size={19} aria-hidden="true" />
        <span>Patients</span>
      </button>
      <button
        className={`nav-item ${active === "collection" ? "nav-item-active" : ""}`}
        type="button"
        onClick={() => onSelect("collection")}
        aria-current={active === "collection" ? "page" : false}
      >
        <WalletCards size={19} aria-hidden="true" />
        <span>Collection</span>
      </button>
    </nav>
  );
}