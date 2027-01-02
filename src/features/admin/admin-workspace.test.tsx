import { fireEvent, render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const routerMocks = vi.hoisted(() => ({ pathname: "/admin/", clinicId: "1" }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    params,
    ...props
  }: {
    to: string;
    children: ReactNode;
    params?: { clinicId?: string };
    [key: string]: unknown;
  }) => {
    const href = to.includes("$clinicId") ? to.replace("$clinicId", params?.clinicId ?? "1") : to;
    return (
      <a href={href} {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </a>
    );
  },
  Navigate: ({ to }: { to: string }) => (
    <a data-testid="admin-redirect" href={to}>
      Redirecting
    </a>
  ),
  useLocation: () => ({ pathname: routerMocks.pathname }),
  useNavigate: () => vi.fn(),
  useParams: () => ({ clinicId: routerMocks.clinicId }),
}));

import { PatientPreviewProvider } from "../patients/patient-preview-context";
import { PaymentPreviewProvider } from "../payments/payment-preview-context";
import { TreatmentPreviewProvider } from "../treatments/treatment-preview-context";
import { initialPatients } from "../patients/data";
import { initialPayments } from "../payments/data";
import { initialTreatmentSessions } from "../treatments/data";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { AdminAuthProvider } from "./auth-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AdminPatientDirectoryPage } from "./pages/AdminPatientDirectoryPage";
import { OutstandingPaymentsPage } from "./pages/OutstandingPaymentsPage";
import { ClinicDetailPage } from "../clinics/pages/ClinicDetailPage";
import { ClinicListPage } from "../clinics/pages/ClinicListPage";
import { ReportsPage } from "../reports/pages/ReportsPage";
import {
  adminPreviewClinics,
  getClinicPerformance,
  getDashboardSummary,
  getOutstandingPatients,
  getPaymentReport,
  getReportRange,
} from "./data";

function renderWithData(component: ReactNode, authenticated = true) {
  if (authenticated) {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            id: 1,
            username: "central-admin",
            email: "admin@example.test",
            is_staff: true,
            is_superuser: false,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (authenticated) {
    queryClient.setQueryData(["admin", "profile"], {
      id: 1,
      username: "central-admin",
      email: "admin@example.test",
      is_staff: true,
      is_superuser: false,
    });
  }
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminAuthProvider>
        <PatientPreviewProvider>
          <TreatmentPreviewProvider>
            <PaymentPreviewProvider>{component}</PaymentPreviewProvider>
          </TreatmentPreviewProvider>
        </PatientPreviewProvider>
      </AdminAuthProvider>
    </QueryClientProvider>,
  );
}

function renderLogin() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminAuthProvider>
        <AdminLoginPage />
      </AdminAuthProvider>
    </QueryClientProvider>,
  );
}

describe("central admin preview", () => {
  beforeEach(() => {
    routerMocks.pathname = "/admin/";
    routerMocks.clinicId = "1";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Authentication credentials were not provided." }), {
          status: 403,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
  });

  it("validates login fields and keeps preview access labelled as unauthenticated", () => {
    renderLogin();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a username and password");
    expect(screen.getByRole("link", { name: "Open preview" })).toHaveAttribute("href", "/admin");
  });

  it("redirects admin workspace access to login when no Django session exists", async () => {
    renderWithData(<AdminDashboardPage />, false);
    const redirectLink = await screen.findByTestId("admin-redirect");
    expect(redirectLink).toHaveAttribute("href", "/admin/login");
    expect(screen.queryByRole("heading", { name: "Central dashboard" })).not.toBeInTheDocument();
  });

  it("renders dashboard metrics and available clinic performance", () => {
    renderWithData(<AdminDashboardPage />);
    expect(screen.getByRole("heading", { name: "Central dashboard" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Six clinics are in the product scope. This local preview currently contains detailed records for Andheri clinic only.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Andheri clinic/ })[0]).toHaveAttribute(
      "href",
      "/admin/clinics/1",
    );
  });

  it("lists only real preview clinics and opens supported clinic details", () => {
    const list = renderWithData(<ClinicListPage />);
    expect(screen.getByRole("heading", { name: "Clinics" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Andheri clinic" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View clinic details" })).toHaveAttribute(
      "href",
      "/admin/clinics/1",
    );
    list.unmount();
    renderWithData(<ClinicDetailPage />);
    expect(screen.getByRole("heading", { name: "Andheri clinic" })).toBeInTheDocument();
    expect(screen.getAllByText("Not included in local preview data")).toHaveLength(3);
  });

  it("searches the combined patient directory by name and filters by clinic", () => {
    renderWithData(<AdminPatientDirectoryPage />);
    const search = screen.getByLabelText("Search patients by name, mobile, or ID");
    fireEvent.change(search, { target: { value: "Asha" } });
    expect(screen.getByRole("link", { name: /Asha Sharma/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Asha Patel/ })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Filter patients by clinic" }), {
      target: { value: "Andheri clinic" },
    });
    expect(screen.getByRole("link", { name: /Asha Sharma/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Asha Patel/ })).toBeInTheDocument();
    fireEvent.change(search, { target: { value: "not found" } });
    expect(
      screen.getByRole("heading", { name: "No patients match this search" }),
    ).toBeInTheDocument();
  });

  it("shows positive outstanding balances and keeps negative credit out of that endpoint list", () => {
    renderWithData(<OutstandingPaymentsPage />);
    expect(screen.getByRole("heading", { name: "Outstanding payments" })).toBeInTheDocument();
    expect(screen.getByText("₹150", { exact: true })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Asha Sharma/ })).toBeInTheDocument();

    const creditPayments = [
      ...initialPayments,
      { ...initialPayments[0]!, id: 4, patient: "PT-0182", amount: 650 },
    ];
    const summary = getDashboardSummary(
      6,
      initialPatients,
      initialTreatmentSessions,
      creditPayments,
    );
    expect(summary.total_outstanding).toBe(-650);
    expect(
      getOutstandingPatients(
        adminPreviewClinics,
        initialPatients,
        initialTreatmentSessions,
        creditPayments,
      ),
    ).toHaveLength(1);
  });

  it("renders date-driven report metrics and its no-transactions state", () => {
    renderWithData(<ReportsPage />);
    expect(screen.getByRole("heading", { name: "Reports & analytics" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "No collection transactions in this period" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Daily" }));
    expect(screen.getByRole("button", { name: "Daily" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Report date")).toBeInTheDocument();
  });

  it("matches backend clinic performance, report range, and payment totals from shared preview data", () => {
    expect(
      getClinicPerformance(
        adminPreviewClinics,
        initialPatients,
        initialTreatmentSessions,
        initialPayments,
      ),
    ).toEqual([
      {
        clinic_id: 1,
        clinic_name: "Andheri clinic",
        total_patients: 3,
        total_sessions: 2,
        total_collection: 1200,
      },
    ]);
    expect(getReportRange("week", "2026-06-19")).toEqual({
      start: "2026-06-13",
      end: "2026-06-19",
    });
    expect(getPaymentReport(initialPayments, "2026-06-19", "2026-06-19")).toEqual({
      total_transactions: 2,
      cash_collection: 0,
      online_collection: 950,
      total_collection: 950,
    });
  });
});
