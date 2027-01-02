import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { patientQueryKeys } from "../patient-api";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    ...props
  }: { to: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={to} {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}>
      {children}
    </a>
  ),
  useParams: () => ({ patientId: "19" }),
}));

import { PatientProfilePage } from "./PatientProfilePage";

const clinic = {
  id: 4,
  clinic_name: "Powai clinic",
  address: "",
  contact_number: "9876543210",
  assigned_staff: "",
  is_active: true,
  created_at: "",
  updated_at: "",
};
const initialPatient = {
  id: 19,
  patient_name: "Sam Example",
  phone_number: "98765 00001",
  clinic: 4,
  address: "North Road",
  created_at: "2027-01-01T00:00:00Z",
  updated_at: "2027-01-01T00:00:00Z",
  is_active: true,
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderProfile(options: { failUpdate?: boolean } = {}) {
  let patient = { ...initialPatient };
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === "/api/clinics/") return response([clinic]);
    if (url === "/api/patients/" && (!init?.method || init.method === "GET"))
      return response([patient]);
    if (url === "/api/patients/19/" && (!init?.method || init.method === "GET"))
      return response(patient);
    if (url === "/api/patients/19/" && init?.method === "PATCH") {
      if (options.failUpdate) return response({ detail: "Patient update was rejected." }, 400);
      const update = JSON.parse(String(init.body)) as Partial<typeof patient>;
      patient = { ...patient, ...update, updated_at: "2027-01-02T00:00:00Z" };
      return response(patient);
    }
    if (url === "/api/treatments/?patient_id=19") return response([]);
    if (url === "/api/payments/?patient_id=19") return response([]);
    if (url === "/api/payments/patient/19/summary/")
      return response({ patient_id: 19, total_paid: "0.00", outstanding_balance: "0.00" });
    return response({ detail: `Unexpected request ${init?.method ?? "GET"} ${url}` }, 404);
  });
  vi.stubGlobal("fetch", fetchMock);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  queryClient.setQueryData(patientQueryKeys.search("Sam"), [initialPatient]);
  const view = render(
    <QueryClientProvider client={queryClient}>
      <PatientProfilePage />
    </QueryClientProvider>,
  );
  return { ...view, fetchMock, queryClient };
}

describe("patient profile editing", () => {
  beforeEach(() => {
    document.cookie = "csrftoken=test-token; path=/";
  });

  it("prefills editable fields, patches them without clinic reassignment, and refreshes patient queries", async () => {
    const { fetchMock, queryClient } = renderProfile();
    expect(await screen.findByRole("heading", { name: "Sam Example" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit patient" }));
    expect(screen.getByLabelText("Patient name *")).toHaveValue("Sam Example");
    expect(screen.getByLabelText("Phone number *")).toHaveValue("98765 00001");
    expect(screen.getByLabelText("Address Optional")).toHaveValue("North Road");
    expect(
      screen.getByText("Clinic assignment: Powai clinic (cannot be changed)"),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Patient name *"), {
      target: { value: "Sam Updated" },
    });
    fireEvent.change(screen.getByLabelText("Phone number *"), {
      target: { value: "98765 00002" },
    });
    fireEvent.change(screen.getByLabelText("Address Optional"), {
      target: { value: "South Road" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("heading", { name: "Sam Updated" })).toBeInTheDocument();
    expect(screen.getByText("Patient information updated.")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "98765 00002" })).toHaveLength(2);
    expect(screen.getByText("South Road")).toBeInTheDocument();
    const patchCall = fetchMock.mock.calls.find(
      ([url, init]) => String(url) === "/api/patients/19/" && init?.method === "PATCH",
    );
    expect(JSON.parse(String(patchCall?.[1]?.body))).toEqual({
      patient_name: "Sam Updated",
      phone_number: "98765 00002",
      address: "South Road",
    });
    expect(JSON.parse(String(patchCall?.[1]?.body))).not.toHaveProperty("clinic");
    await waitFor(() =>
      expect(queryClient.getQueryState(patientQueryKeys.search("Sam"))?.isInvalidated).toBe(true),
    );
    expect(
      fetchMock.mock.calls.filter(
        ([url, init]) =>
          String(url) === "/api/patients/" && (!init?.method || init.method === "GET"),
      ).length,
    ).toBeGreaterThan(1);
  });

  it("validates required fields and matching backend character limits", async () => {
    const { fetchMock } = renderProfile();
    await screen.findByRole("heading", { name: "Sam Example" });
    fireEvent.click(screen.getByRole("button", { name: "Edit patient" }));
    expect(screen.getByLabelText("Patient name *")).toHaveAttribute("maxLength", "150");
    expect(screen.getByLabelText("Phone number *")).toHaveAttribute("maxLength", "15");
    fireEvent.change(screen.getByLabelText("Patient name *"), { target: { value: " " } });
    fireEvent.change(screen.getByLabelText("Phone number *"), { target: { value: " " } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("Enter the patient's name.")).toBeInTheDocument();
    expect(screen.getByText("Enter the patient's phone number.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Patient name *"), {
      target: { value: "P".repeat(151) },
    });
    fireEvent.change(screen.getByLabelText("Phone number *"), {
      target: { value: "9".repeat(16) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("Patient name must be 150 characters or fewer.")).toBeInTheDocument();
    expect(screen.getByText("Phone number must be 15 characters or fewer.")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PATCH")).toBe(false);
  });

  it("displays backend update errors and keeps the edit form open", async () => {
    renderProfile({ failUpdate: true });
    await screen.findByRole("heading", { name: "Sam Example" });
    fireEvent.click(screen.getByRole("button", { name: "Edit patient" }));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Patient update was rejected.");
    expect(screen.getByLabelText("Patient name *")).toBeInTheDocument();
  });
});
