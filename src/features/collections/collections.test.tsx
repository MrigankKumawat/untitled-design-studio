import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DailyCollectionPage } from "./pages/DailyCollectionPage";
import { formatCollectionDate, getClinicToday, shiftDate } from "./data";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

const today = getClinicToday();
const previousDate = shiftDate(today, -1);
const clinics = [
  {
    id: 7,
    clinic_name: "Clinic A",
    address: "",
    contact_number: "",
    assigned_staff: "",
    is_active: true,
    created_at: "",
    updated_at: "",
  },
  {
    id: 8,
    clinic_name: "Clinic B",
    address: "",
    contact_number: "",
    assigned_staff: "",
    is_active: true,
    created_at: "",
    updated_at: "",
  },
];
const patients = [
  {
    id: 42,
    patient_name: "Patient A",
    phone_number: "1111111111",
    clinic: 7,
    address: "",
    created_at: "",
    updated_at: "",
    is_active: true,
  },
  {
    id: 43,
    patient_name: "Patient B",
    phone_number: "2222222222",
    clinic: 8,
    address: "",
    created_at: "",
    updated_at: "",
    is_active: true,
  },
];
const payments = [
  {
    id: 101,
    patient: 42,
    amount: "10.00",
    payment_date: today,
    payment_method: "cash",
    transaction_reference: "CASH-101",
    notes: "",
    created_at: "",
    updated_at: "",
  },
  {
    id: 102,
    patient: 42,
    amount: "15.00",
    payment_date: today,
    payment_method: "online",
    transaction_reference: "ONLINE-102",
    notes: "",
    created_at: "",
    updated_at: "",
  },
  {
    id: 103,
    patient: 42,
    amount: "5.00",
    payment_date: previousDate,
    payment_method: "cash",
    transaction_reference: "CASH-103",
    notes: "",
    created_at: "",
    updated_at: "",
  },
  {
    id: 104,
    patient: 43,
    amount: "99.00",
    payment_date: today,
    payment_method: "cash",
    transaction_reference: "CLINIC-B-104",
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

function summary(clinicId: number, date: string) {
  const values =
    clinicId === 8
      ? { cash_collection: "99.00", online_collection: "0.00", total_collection: "99.00" }
      : date === today
        ? { cash_collection: "10.00", online_collection: "15.00", total_collection: "25.00" }
        : date === previousDate
          ? { cash_collection: "5.00", online_collection: "0.00", total_collection: "5.00" }
          : { cash_collection: "0.00", online_collection: "0.00", total_collection: "0.00" };
  return { clinic_id: clinicId, clinic_name: clinicId === 8 ? "Clinic B" : "Clinic A", ...values };
}

function mockApi({ pending = false, failCollectionOnce = false } = {}) {
  let shouldFail = failCollectionOnce;
  const fetchMock = vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/clinics/") return Promise.resolve(response(clinics));
    if (url === "/api/patients/") return Promise.resolve(response(patients));
    if (url.startsWith("/api/collections/clinic/")) {
      if (pending) return new Promise<Response>(() => undefined);
      if (shouldFail) {
        shouldFail = false;
        return Promise.resolve(response({ error: "Collection API unavailable." }, 503));
      }
      const match = /clinic\/(\d+)\/?\?date=(\d{4}-\d{2}-\d{2})/.exec(url);
      return Promise.resolve(
        match ? response(summary(Number(match[1]), match[2] ?? today)) : response({}, 400),
      );
    }
    if (url === "/api/payments/?patient_id=42") {
      return pending
        ? new Promise<Response>(() => undefined)
        : Promise.resolve(response(payments.filter((item) => item.patient === 42)));
    }
    if (url === "/api/payments/?patient_id=43") {
      return pending
        ? new Promise<Response>(() => undefined)
        : Promise.resolve(response(payments.filter((item) => item.patient === 43)));
    }
    return Promise.resolve(response({ error: `Unexpected request: ${url}` }, 404));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  queryClient.setQueryData(["clinics", "list"], clinics);
  queryClient.setQueryData(["patients", "list"], patients);
  return render(
    <QueryClientProvider client={queryClient}>
      <DailyCollectionPage />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("daily collections", () => {
  it("uses the Asia/Kolkata date for today and keeps shifts timezone-safe", () => {
    expect(getClinicToday(new Date("2026-06-18T20:00:00.000Z"))).toBe("2026-06-19");
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("loads today's clinic totals and actual patient transactions by default", async () => {
    const fetchMock = mockApi();
    renderPage();

    expect(screen.getByLabelText("Collection date")).toHaveValue(today);
    expect(screen.getByRole("heading", { name: "Daily collection" })).toBeInTheDocument();
    expect(await screen.findAllByText("Patient A")).toHaveLength(2);
    expect(screen.getAllByText("₹25", { exact: true })).toHaveLength(1);
    expect(screen.getAllByText("₹10", { exact: true })).toHaveLength(2);
    expect(screen.getAllByText("₹15", { exact: true })).toHaveLength(2);
    expect(screen.getByText("2 transactions")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/collections/clinic/7/?date=${today}`,
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("refreshes the selected summary when navigating to previous and next dates", async () => {
    const fetchMock = mockApi();
    renderPage();
    await screen.findAllByText("Patient A");

    fireEvent.click(screen.getByRole("button", { name: "Previous date" }));
    await waitFor(() => expect(screen.getByLabelText("Collection date")).toHaveValue(previousDate));
    expect(await screen.findByText("CASH-103", { exact: false })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/collections/clinic/7/?date=${previousDate}`,
      expect.objectContaining({ method: "GET" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Next date" }));
    await waitFor(() => expect(screen.getByLabelText("Collection date")).toHaveValue(today));
    expect(await screen.findByText("ONLINE-102", { exact: false })).toBeInTheDocument();
  });

  it("refreshes for the date picker and changes collection clinic from real clinic records", async () => {
    const fetchMock = mockApi();
    renderPage();
    await screen.findAllByText("Patient A");

    const nextDate = shiftDate(today, 2);
    fireEvent.change(screen.getByLabelText("Collection date"), { target: { value: nextDate } });
    expect(
      await screen.findByRole("heading", { name: "No collections for this date" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/collections/clinic/7/?date=${nextDate}`,
      expect.objectContaining({ method: "GET" }),
    );

    fireEvent.change(screen.getByLabelText("Collection clinic"), { target: { value: "8" } });
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        `/api/collections/clinic/8/?date=${nextDate}`,
        expect.objectContaining({ method: "GET" }),
      ),
    );
    expect(
      await screen.findByRole("heading", { name: "No collections for this date" }),
    ).toBeInTheDocument();
  });

  it("shows clinic-specific transactions and only requests patients associated with that clinic", async () => {
    const fetchMock = mockApi();
    renderPage();
    await screen.findAllByText("Patient A");
    fireEvent.change(screen.getByLabelText("Collection clinic"), { target: { value: "8" } });

    expect(await screen.findByText("Patient B")).toBeInTheDocument();
    expect(screen.getByText("CLINIC-B-104", { exact: false })).toBeInTheDocument();
    expect(screen.getAllByText("1 transaction")).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/collections/clinic/8/?date=${today}`,
      expect.objectContaining({ method: "GET" }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/payments/?patient_id=43",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("shows loading, an empty date, and retryable collection API errors", async () => {
    mockApi({ pending: true });
    const loadingView = renderPage();
    expect(screen.getByText("Loading collection…")).toBeInTheDocument();
    loadingView.unmount();

    mockApi({ failCollectionOnce: true });
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Collection API unavailable.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("CASH-101", { exact: false })).toBeInTheDocument();
  });
});
