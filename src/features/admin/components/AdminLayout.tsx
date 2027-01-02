import { Link, Navigate, useLocation, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  Activity,
  Building2,
  ChartNoAxesCombined,
  CircleDollarSign,
  LayoutDashboard,
  LogOut,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { useAdminAuth } from "../auth-context";
import "../admin.css";

const navigation = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/clinics", label: "Clinics", icon: Building2 },
  { to: "/admin/patients", label: "Patients", icon: Users },
  { to: "/admin/outstanding", label: "Outstanding", icon: CircleDollarSign },
  { to: "/admin/reports", label: "Reports", icon: ChartNoAxesCombined },
] as const;

function isActivePath(pathname: string, target: string): boolean {
  const current = pathname.replace(/\/$/, "");
  const normalizedTarget = target.replace(/\/$/, "");
  return (
    current === normalizedTarget ||
    (normalizedTarget !== "/admin" && current.startsWith(`${normalizedTarget}/`))
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const auth = useAdminAuth();
  const [logoutError, setLogoutError] = useState("");
  async function signOut() {
    setLogoutError("");
    try {
      await auth.logout();
      await navigate({ to: "/admin/login", replace: true });
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Sign out failed. Try again.");
    }
  }
  if (auth.isLoading) {
    return (
      <main className="admin-content" aria-live="polite" aria-busy="true">
        Checking administrator session…
      </main>
    );
  }
  if (!auth.admin && !auth.sessionError) return <Navigate to="/admin/login" replace />;
  if (!auth.admin) {
    return (
      <main className="admin-content">
        <p className="admin-form-error" role="alert">
          {auth.sessionError}
        </p>
        <button
          className="admin-secondary-button"
          type="button"
          onClick={() => void auth.retrySession()}
          disabled={auth.isCheckingSession}
        >
          {auth.isCheckingSession ? "Checking session…" : "Retry session check"}
        </button>
        <Link to="/admin/login" className="admin-secondary-button">
          Return to administrator sign in
        </Link>
      </main>
    );
  }
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Central admin workspace">
        <Link to="/admin" className="admin-brand">
          <span className="admin-brand-mark">
            <Activity size={19} aria-hidden="true" />
          </span>
          <span>
            <strong>PhysioFlow</strong>
            <small>CENTRAL ADMIN</small>
          </span>
        </Link>
        <div className="admin-sidebar-caption">WORKSPACE</div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {navigation.map(({ to, label, icon: Icon }) => {
            const active = isActivePath(pathname, to);
            return (
              <Link
                key={to}
                to={to}
                className={`admin-nav-link ${active ? "admin-nav-link-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <Link to="/" className="admin-back-link">
          <LogOut size={16} aria-hidden="true" /> Clinic staff workspace
        </Link>
      </aside>
      <div className="admin-main-wrap">
        <header className="admin-topbar">
          <div className="admin-mobile-brand">
            <span className="admin-brand-mark">
              <Activity size={18} aria-hidden="true" />
            </span>
            <strong>PhysioFlow</strong>
          </div>
          <span className="admin-preview-tag" aria-live="polite">
            {auth.isLoading
              ? "Checking admin session…"
              : auth.admin
                ? `Signed in as ${auth.admin.username}`
                : "Preview workspace · No authentication"}
          </span>
          {auth.admin && (
            <button
              className="admin-back-link"
              type="button"
              onClick={signOut}
              disabled={auth.isLoggingOut}
            >
              <LogOut size={16} aria-hidden="true" />
              {auth.isLoggingOut ? "Signing out…" : "Sign out"}
            </button>
          )}
        </header>
        {(auth.sessionError || logoutError) && (
          <p className="admin-form-error" role="alert">
            {logoutError || auth.sessionError}
          </p>
        )}
        <nav className="admin-mobile-nav" aria-label="Admin navigation">
          {navigation.map(({ to, label }) => {
            const active = isActivePath(pathname, to);
            return (
              <Link
                key={to}
                to={to}
                className={
                  active ? "admin-mobile-link admin-mobile-link-active" : "admin-mobile-link"
                }
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
