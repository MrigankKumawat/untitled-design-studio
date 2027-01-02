import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { getClinicToday } from "../../collections/data";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    children,
    ...props
  }: { to: string; params?: { patientId?: string }; children: ReactNode } & Record<
    string,
    unknown
  >) => (
    <a
      href={to === "/patients/$patientId" ? `/patients/${params?.patientId}` : to}
      {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}
    >
      {children}
    </a>
  ),
}));

import { TodayPage } from "./TodayPage";

const today = getClinicToday();
const clinic = {
  id: 7,
  clinic_name: "Harbor Physiotherapy",
  address: "Real Clinic Road",
  contact_number: "9876543210",
  assigned_staff: "",
  is_active: true,
  created_at: "",
  updated_at: "",
};
const patient = {
  id: 21,
  patient_name: "Morgan Patient",
  phone_number: "9876500000",
  clinic: clinic.id,
  address: "",
  created_at: "",
  updated_at: "",
  is_active: true,
};
const sessions = [
  {
    id: 301,
    patient: patient.id,
    treatment_date: today,
    description: "Mobility session",
    status: "scheduled",
    session_charge: "400.00",
    created_at: "",
    updated_at: "",
  },
  {
    id: 302,
    patient: patient.id,
    treatment_date: today,
    description: "Strength session",
    status: "completed",
    session_charge: "500.00",
    created_at: "",
    updated_at: "",
  },
  {
    id: 303,
    patient: patient.id,
    treatment_date: today,
    description: "Cancelled session",
    status: "cancelled",
    session_charge: "0.00",
    created_at: "",
    updated_at: "",
  },
];
const payments = [
  {
    id: 401,
    patient: patient.id,
    amount: "500.00",
    payment_date: today,
    payment_method: "cash",
    transaction_reference: "",
    notes: "",
    created_at: "",
    updated_at: "",
  },
  {
    id: 402,
    patient: patient.id,
    amount: "200.00",
    payment_date: today,
    payment_method: "online",
    transaction_reference: "TX-402",
    notes: "",
    created_at: "",
    updated_at: "",
  },
];

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function makeFetch(empty = false, failActivity = false) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/clinics/") return response([clinic]);
    if (url === "/api/patients/") return response(empty ? [] : [patient]);
    if (url === `/api/collections/clinic/${clinic.id}/?date=${today}`)
      return response({
        clinic_id: clinic.id,
        clinic_name: clinic.clinic_name,
        cash_collection: empty ? "0.00" : "500.00",
        online_collection: empty ? "0.00" : "200.00",
        total_collection: empty ? "0.00" : "700.00",
      });
    if (url === `/api/payments/?patient_id=${patient.id}`) return response(empty ? [] : payments);
    if (url === `/api/treatments/?patient_id=${patient.id}`) return response(empty ? [] : sessions);
    if (url.startsWith("/api/reports/patient-activity/")) {
      if (failActivity) return response({ detail: "Activity report is unavailable." }, 503);
      return response({
        start_date: today,
        end_date: today,
        total_patients_registered: empty ? 0 : 1,
        total_patients_treated: empty ? 0 : 1,
        total_sessions: empty ? 0 : 1,
      });
    }
    return response({ detail: `Unexpected request: ${url}` }, 404);
  });
}

function renderToday(fetchMock: ReturnType<typeof makeFetch>) {
  vi.stubGlobal("fetch", fetchMock);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <TodayPage />
    </QueryClientProvider>,
  );
}

describe("Today dashboard", () => {
  it("shows real clinic collection, sessions, patient activity, quick actions, and navigation", async () => {
    const fetchMock = makeFetch();
    const { container } = renderToday(fetchMock);

    expect(
      await screen.findByRole("heading", { name: /Every small step in rehabilitation/ }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Today's collection" })).toBeInTheDocument();
    expect(screen.getByText("Harbor Physiotherapy")).toBeInTheDocument();
    expect(await screen.findByText(/700/)).toBeInTheDocument();
    expect(await screen.findByText(/500/)).toBeInTheDocument();
    expect(await screen.findByText(/200/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Morgan Patient" })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "Morgan Patient" })[0]).toHaveAttribute(
      "href",
      "/patients/21",
    );
    expect(await screen.findByText("Mobility session")).toBeInTheDocument();
    expect(await screen.findByText("Strength session")).toBeInTheDocument();
    expect(screen.queryByText("Cancelled session")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Add patient/ })).toHaveAttribute(
      "href",
      "/patients/new",
    );
    expect(screen.getByRole("link", { name: /Find patient/ })).toHaveAttribute("href", "/patients");
    expect(screen.getByRole("navigation", { name: "Clinic navigation" })).toBeInTheDocument();

    const metricValues = Array.from(container.querySelectorAll(".metric-tile > strong")).map(
      (item) => item.textContent,
    );
    expect(metricValues).toEqual(["2", "1", "1"]);
    const pageText = container.textContent ?? "";
    for (const removedContent of [
      "Good morning, Priya",
      "Andheri Clinic",
      "DEMO PREVIEW",
      "5,600",
      "3,200",
      "2,400",
      "Asha Sharma",
      "Rahul Mehta",
      "Meera Iyer",
      "Sample amounts",
      "Sample clinic data",
    ]) {
      expect(pageText).not.toContain(removedContent);
    }
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(`/api/reports/patient-activity/?start_date=${today}`),
      expect.anything(),
    );
  });

  it("shows real zero totals and clean empty states when the clinic has no records today", async () => {
    renderToday(makeFetch(true));
    expect(await screen.findByRole("heading", { name: "Today's collection" })).toBeInTheDocument();
    expect(await screen.findByText(/No payment transactions recorded/)).toBeInTheDocument();
    expect(
      await screen.findByText(
        "No scheduled or completed sessions are recorded for this clinic today.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/0 sessions/)).toBeInTheDocument();
  });

  it("shows a retryable state when a real activity endpoint fails", async () => {
    renderToday(makeFetch(false, true));
    expect(await screen.findByRole("alert")).toHaveTextContent("Activity report is unavailable.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
