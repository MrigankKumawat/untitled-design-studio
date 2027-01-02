import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    params?: { clinicId?: string; patientId?: string };
    [key: string]: unknown;
  }) => (
    <a
      href={to
        .replace("$clinicId", params?.clinicId ?? "1")
        .replace("$patientId", params?.patientId ?? "")}
      {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}
    >
      {children}
    </a>
  ),
  Navigate: ({ to }: { to: string }) => (
    <a data-testid="admin-redirect" href={to}>
      Redirecting
    </a>
  ),
  useLocation: () => ({ pathname: routerMocks.pathname }),
  useNavigate: () => vi.fn(),
  useParams: () => ({ clinicId: routerMocks.clinicId }),
}));

import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { AdminAuthProvider } from "./auth-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AdminPatientDirectoryPage } from "./pages/AdminPatientDirectoryPage";
import {
  createPatientQueryClient,
  patientRecordsForTests,
} from "../../test/patient-api-test-utils";
import { OutstandingPaymentsPage } from "./pages/OutstandingPaymentsPage";
import { ClinicDetailPage } from "../clinics/pages/ClinicDetailPage";
import { ClinicListPage } from "../clinics/pages/ClinicListPage";
import { ReportsPage } from "../reports/pages/ReportsPage";
import { ClinicWorkspaceLayout } from "../patients/components/ClinicWorkspaceLayout";
import { usePatients } from "../patients/patient-api";
import { getReportRange } from "./data";

const testClinics = Array.from({ length: 6 }, (_, index) => ({
  id: index + 1,
  clinic_name: index === 0 ? "Central test clinic" : `Clinic ${index + 1}`,
  address: `${index + 1} Test Road`,
  contact_number: "9000000000",
  assigned_staff: "",
  is_active: true,
  created_at: "",
  updated_at: "",
}));
const performance = testClinics.map((clinic) => ({
  clinic_id: clinic.id,
  clinic_name: clinic.clinic_name,
  total_patients: clinic.id === 1 ? 3 : 0,
  total_sessions: clinic.id === 1 ? 2 : 0,
  total_collection: clinic.id === 1 ? "1200.00" : "0.00",
}));
const reportBody = {
  report_date: "2027-01-03",
  start_date: "2026-12-28",
  end_date: "2027-01-03",
  total_patients_treated: 2,
  total_sessions: 4,
  cash_collection: "200.00",
  online_collection: "750.00",
  total_collection: "950.00",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function mockApi(
  options: {
    failPath?: string;
    unauthenticated?: boolean;
    emptyTrend?: boolean;
    failClinicMutation?: boolean;
  } = {},
) {
  const clinicRecords = testClinics.map((clinic) => ({ ...clinic }));
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    if (options.failPath && url.includes(options.failPath))
      return response({ detail: "API unavailable" }, 503);
    if (url === "/api/admin/profile/")
      return options.unauthenticated
        ? response({ detail: "Authentication credentials were not provided." }, 403)
        : response({
            id: 1,
            username: "central-admin",
            email: "admin@example.test",
            is_staff: true,
            is_superuser: false,
          });
    if (url === "/api/admin/login/" && method === "GET")
      return response({ csrfToken: "test-csrf-token" });
    if (url === "/api/clinics/" && method === "POST") {
      if (options.failClinicMutation)
        return response({ detail: "Clinic could not be created." }, 400);
      const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      const newClinic = {
        id: Math.max(...clinicRecords.map((clinic) => clinic.id)) + 1,
        clinic_name: String(body["clinic_name"] ?? ""),
        contact_number: String(body["contact_number"] ?? ""),
        address: String(body["address"] ?? ""),
        assigned_staff: String(body["assigned_staff"] ?? ""),
        is_active: true,
        created_at: "",
        updated_at: "",
      };
      clinicRecords.push(newClinic);
      return response(newClinic, 201);
    }
    if (url === "/api/clinics/" && method === "GET") return response(clinicRecords);
    if (url.match(/^\/api\/clinics\/\d+\/$/) && method === "PATCH") {
      if (options.failClinicMutation)
        return response({ detail: "Clinic could not be updated." }, 400);
      const clinic = clinicRecords.find((item) => item.id === Number(url.split("/")[3]));
      if (!clinic) return response({ detail: "Not found" }, 404);
      Object.assign(clinic, JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
      return response(clinic);
    }
    if (url.match(/^\/api\/clinics\/\d+\/$/))
      return response(
        clinicRecords.find((clinic) => clinic.id === Number(url.split("/")[3])) ?? {
          detail: "Not found",
        },
        url.includes("/1/") ? 200 : 404,
      );
    if (url === "/api/dashboard/summary/")
      return response({
        total_clinics: 6,
        total_patients: 3,
        total_collections: "1200.00",
        total_outstanding: "150.00",
      });
    if (url === "/api/dashboard/clinic-performance/") return response(performance);
    if (url === "/api/dashboard/outstanding-payments/")
      return response([
        {
          patient_id: 101,
          patient_name: "Asha Sharma",
          clinic_id: 1,
          outstanding_balance: "150.00",
        },
      ]);
    if (
      url.startsWith("/api/reports/daily/") ||
      url.startsWith("/api/reports/weekly/") ||
      url.startsWith("/api/reports/monthly/")
    )
      return response(reportBody);
    if (url.startsWith("/api/reports/payments/"))
      return response(
        options.emptyTrend
          ? {
              total_transactions: 0,
              cash_collection: "0.00",
              online_collection: "0.00",
              total_collection: "0.00",
            }
          : {
              total_transactions: 2,
              cash_collection: "200.00",
              online_collection: "750.00",
              total_collection: "950.00",
            },
      );
    if (url.startsWith("/api/reports/collection-trends/"))
      return response(
        options.emptyTrend
          ? []
          : [
              {
                date: "2027-01-02",
                cash_collection: "200.00",
                online_collection: "0.00",
                total_collection: "200.00",
              },
              {
                date: "2027-01-03",
                cash_collection: "0.00",
                online_collection: "750.00",
                total_collection: "750.00",
              },
            ],
      );
    if (url.startsWith("/api/patients/search/")) {
      const query = new URL(url, "http://localhost").searchParams.get("q")?.toLowerCase() ?? "";
      return response(
        patientRecordsForTests.filter(
          (patient) =>
            patient.patient_name.toLowerCase().includes(query) ||
            patient.phone_number.includes(query),
        ),
      );
    }
    if (url === "/api/patients/") return response(patientRecordsForTests);
    if (url.startsWith("/api/patients/"))
      return response(
        patientRecordsForTests.find((patient) => String(patient.id) === url.split("/")[3]) ?? {
          detail: "Not found",
        },
        200,
      );
    return response({ detail: `Unexpected ${method} ${url}` }, 403);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderWithData(
  component: ReactNode,
  authenticated = true,
  options: {
    failPath?: string;
    unauthenticated?: boolean;
    emptyTrend?: boolean;
    failClinicMutation?: boolean;
  } = {},
) {
  const fetchMock = mockApi(options);
  const queryClient = createPatientQueryClient();
  if (authenticated)
    queryClient.setQueryData(["admin", "profile"], {
      id: 1,
      username: "central-admin",
      email: "admin@example.test",
      is_staff: true,
      is_superuser: false,
    });
  return {
    ...render(
      <QueryClientProvider client={queryClient}>
        <AdminAuthProvider>{component}</AdminAuthProvider>
      </QueryClientProvider>,
    ),
    fetchMock,
  };
}

function ClinicDropdownProbe() {
  const { clinics } = usePatients();
  return (
    <select aria-label="Patient registration clinic">
      {clinics.map((clinic) => (
        <option key={clinic.id} value={clinic.id}>
          {clinic.clinic_name}
        </option>
      ))}
    </select>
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

describe("central admin API integration", () => {
  beforeEach(() => {
    routerMocks.pathname = "/admin/";
    routerMocks.clinicId = "1";
  });

  it("validates login fields", () => {
    mockApi();
    renderLogin();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a username and password");
  });

  it("redirects workspace access to login when no Django session exists", async () => {
    renderWithData(<AdminDashboardPage />, false, { unauthenticated: true });
    expect(await screen.findByTestId("admin-redirect")).toHaveAttribute("href", "/admin/login");
    expect(screen.queryByRole("heading", { name: "Central dashboard" })).not.toBeInTheDocument();
  });

  it("shows the clinic Admin navigation link and sends anonymous users to admin login", async () => {
    renderWithData(
      <ClinicWorkspaceLayout activeTab="today">Clinic workspace</ClinicWorkspaceLayout>,
      false,
      { unauthenticated: true },
    );
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin/login"),
    );
  });

  it("sends authenticated administrators to the central dashboard", () => {
    renderWithData(
      <ClinicWorkspaceLayout activeTab="today">Clinic workspace</ClinicWorkspaceLayout>,
    );
    expect(screen.getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin");
  });

  it("loads real dashboard metrics and clinic performance for the six clinic records", async () => {
    renderWithData(<AdminDashboardPage />);
    expect(await screen.findByText("Clinics in network")).toBeInTheDocument();
    expect(screen.getByText("All-time payments")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Central test clinic/ })[0]).toHaveAttribute(
      "href",
      "/admin/clinics/1",
    );
    expect(screen.getByText(/2 completed sessions/)).toBeInTheDocument();
  });

  it("loads clinic list and detail from clinic endpoints while preserving real patient links", async () => {
    const list = renderWithData(<ClinicListPage />);
    expect(await screen.findByRole("heading", { name: "Clinic 6" })).toBeInTheDocument();
    list.unmount();
    renderWithData(<ClinicDetailPage />);
    expect(await screen.findByRole("heading", { name: "Central test clinic" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "3 patients" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Asha Sharma/ }).getAttribute("href")).toContain(
      "/patients/",
    );
  });

  it("creates a clinic as active and refreshes clinic data used by patient registration", async () => {
    const { fetchMock } = renderWithData(
      <>
        <ClinicListPage />
        <ClinicDropdownProbe />
      </>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Add Clinic" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Clinic name" }), {
      target: { value: "Northside Clinic" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Contact number" }), {
      target: { value: "9876543210" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create clinic" }));

    expect(await screen.findByRole("heading", { name: "Northside Clinic" })).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: "Northside Clinic" })).toBeInTheDocument();
    const createCall = fetchMock.mock.calls.find(
      ([input, init]) => String(input) === "/api/clinics/" && init?.method === "POST",
    );
    expect(createCall).toBeDefined();
    expect(JSON.parse(String(createCall?.[1]?.body))).not.toHaveProperty("is_active");
    expect(
      fetchMock.mock.calls.filter(([input]) => String(input) === "/api/clinics/").length,
    ).toBeGreaterThan(1);
  });

  it("validates required clinic fields and backend character limits", async () => {
    renderWithData(<ClinicListPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Add Clinic" }));
    fireEvent.click(screen.getByRole("button", { name: "Create clinic" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a clinic name");
    expect(screen.getByRole("textbox", { name: "Clinic name" })).toHaveAttribute(
      "maxLength",
      "150",
    );
    expect(screen.getByRole("textbox", { name: "Contact number" })).toHaveAttribute(
      "maxLength",
      "15",
    );
    expect(screen.getByRole("textbox", { name: "Assigned staff" })).toHaveAttribute(
      "maxLength",
      "255",
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Clinic name" }), {
      target: { value: "Northside Clinic" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create clinic" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a contact number");
    fireEvent.change(screen.getByRole("textbox", { name: "Clinic name" }), {
      target: { value: "N".repeat(151) },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Contact number" }), {
      target: { value: "9876543210" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create clinic" }));
    expect(screen.getByRole("alert")).toHaveTextContent("150 characters or fewer");
    fireEvent.change(screen.getByRole("textbox", { name: "Clinic name" }), {
      target: { value: "Northside Clinic" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Contact number" }), {
      target: { value: "9".repeat(16) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create clinic" }));
    expect(screen.getByRole("alert")).toHaveTextContent("15 characters or fewer");
    fireEvent.change(screen.getByRole("textbox", { name: "Contact number" }), {
      target: { value: "9876543210" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Assigned staff" }), {
      target: { value: "S".repeat(256) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create clinic" }));
    expect(screen.getByRole("alert")).toHaveTextContent("255 characters or fewer");
  });

  it("patches clinic details and activates or deactivates a clinic", async () => {
    const { fetchMock } = renderWithData(<ClinicDetailPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Edit clinic" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Clinic name" }), {
      target: { value: "Central Clinic Updated" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      await screen.findByRole("heading", { name: "Central Clinic Updated" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Deactivate clinic" }));
    expect(await screen.findByRole("button", { name: "Activate clinic" })).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    const patchCalls = fetchMock.mock.calls.filter(
      ([input, init]) => String(input) === "/api/clinics/1/" && init?.method === "PATCH",
    );
    expect(patchCalls).toHaveLength(2);
    expect(JSON.parse(String(patchCalls[0]?.[1]?.body))).toMatchObject({
      clinic_name: "Central Clinic Updated",
    });
    expect(JSON.parse(String(patchCalls[1]?.[1]?.body))).toEqual({ is_active: false });
  });

  it("shows backend errors when clinic creation fails", async () => {
    renderWithData(<ClinicListPage />, true, { failClinicMutation: true });
    fireEvent.click(await screen.findByRole("button", { name: "Add Clinic" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Clinic name" }), {
      target: { value: "Northside Clinic" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Contact number" }), {
      target: { value: "9876543210" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create clinic" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Clinic could not be created");
  });

  it("keeps the all-clinic patient directory API search and clinic filter working", async () => {
    renderWithData(<AdminPatientDirectoryPage />);
    const search = screen.getByLabelText("Search patients by name or mobile number");
    fireEvent.change(search, { target: { value: "Asha" } });
    expect(await screen.findByRole("link", { name: /Asha Sharma/ })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Filter patients by clinic" }), {
      target: { value: "Central test clinic" },
    });
    expect(screen.getByRole("link", { name: /Asha Sharma/ })).toBeInTheDocument();
  });

  it("shows only backend positive outstanding balances with clinic details", async () => {
    renderWithData(<OutstandingPaymentsPage />);
    expect(await screen.findByText("1 patients with an outstanding balance")).toBeInTheDocument();
    expect(screen.getByText("₹150")).toBeInTheDocument();
    expect(screen.getByText("Central test clinic")).toBeInTheDocument();
  });

  it("loads daily, weekly, and monthly reports using backend period metrics", async () => {
    const { fetchMock } = renderWithData(<ReportsPage />);
    expect(
      (await screen.findAllByText("2", { selector: ".admin-stat-card strong" })).length,
    ).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/reports/weekly/?end_date="),
      expect.anything(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Daily" }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/reports/daily/?date="),
        expect.anything(),
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Month to date" }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/reports/monthly/?end_date="),
        expect.anything(),
      ),
    );
  });

  it("shows empty report collections and a retryable API failure", async () => {
    const empty = renderWithData(<ReportsPage />, true, { emptyTrend: true });
    expect(
      await screen.findByRole("heading", { name: "No collection transactions in this period" }),
    ).toBeInTheDocument();
    empty.unmount();
    renderWithData(<AdminDashboardPage />, true, { failPath: "/api/dashboard/summary/" });
    expect(await screen.findByRole("alert")).toHaveTextContent("API unavailable");
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("shows a loading state while dashboard requests are pending", () => {
    renderWithData(<AdminDashboardPage />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading dashboard data");
  });

  it("keeps report range date handling stable", () => {
    expect(getReportRange("week", "2026-06-19")).toEqual({
      start: "2026-06-13",
      end: "2026-06-19",
    });
  });
});
