import type { ReactNode } from "react";

export function AdminQueryError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="admin-empty-state" role="alert">
      <h2>Could not load this data</h2>
      <p>{message}</p>
      <button className="admin-secondary-button" type="button" onClick={retry}>
        Retry
      </button>
    </div>
  );
}

export function AdminQueryLoading({ children = "Loading data…" }: { children?: ReactNode }) {
  return (
    <div className="admin-empty-inline" role="status">
      {children}
    </div>
  );
}
