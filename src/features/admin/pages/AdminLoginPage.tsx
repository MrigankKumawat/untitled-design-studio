import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Activity, LockKeyhole } from "lucide-react";
import { useAdminAuth } from "../auth-context";
import "../admin.css";

export function AdminLoginPage() {
  const [error, setError] = useState("");
  const auth = useAdminAuth();
  const navigate = useNavigate();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const username = String(values.get("username") ?? "").trim();
    const password = String(values.get("password") ?? "");
    if (!username || !password) {
      setError("Enter a username and password to sign in.");
      return;
    }
    setError("");
    try {
      await auth.login(username, password);
      await navigate({ to: "/admin" });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Sign in failed. Try again.");
    }
  }
  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <Link to="/" className="admin-login-brand">
          <span className="admin-brand-mark">
            <Activity size={19} aria-hidden="true" />
          </span>
          <span>
            <strong>PhysioFlow</strong>
            <small>CENTRAL ADMIN</small>
          </span>
        </Link>
        <div className="admin-login-icon">
          <LockKeyhole size={20} aria-hidden="true" />
        </div>
        <p className="admin-eyebrow">SIX-CLINIC NETWORK</p>
        <h1 id="admin-login-title">Administrator sign in</h1>
        <p className="admin-page-description">Access the central clinic overview and reports.</p>
        <form className="admin-login-form" onSubmit={submit} noValidate>
          <label>
            Username
            <input
              name="username"
              autoComplete="username"
              required
              aria-required="true"
              onChange={() => setError("")}
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-required="true"
              onChange={() => setError("")}
            />
          </label>
          {error && (
            <p className="admin-form-error" role="alert">
              {error}
            </p>
          )}
          <button className="admin-primary-button" type="submit" disabled={auth.isLoggingIn}>
            {auth.isLoggingIn ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="admin-preview-access">
          <div>
            <strong>Preview access</strong>
            <p>Opens sample data only. This does not authenticate an administrator.</p>
          </div>
          <Link to="/admin" className="admin-secondary-button">
            Open preview
          </Link>
        </div>
        <Link to="/" className="admin-login-back">
          Return to clinic staff workspace
        </Link>
      </section>
    </main>
  );
}
