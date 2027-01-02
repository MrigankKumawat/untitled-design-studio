import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePatientRecord, usePatients } from "./patient-api";

const clinics = [
  {
    id: 2,
    clinic_name: "Bandra clinic",
    address: "",
    contact_number: "1234567890",
    assigned_staff: "",
    is_active: true,
    created_at: "",
    updated_at: "",
  },
  {
    id: 4,
    clinic_name: "Powai clinic",
    address: "",
    contact_number: "1234567891",
    assigned_staff: "",
    is_active: true,
    created_at: "",
    updated_at: "",
  },
];
const patient = {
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

function PatientApiHarness() {
  const { patients, clinics: clinicRows, addPatient, isLoading, error } = usePatients();
  const detail = usePatientRecord("19");
  return (
    <div>
      {isLoading
        ? "Loading"
        : patients.map((item) => `${item.id}:${item.name}:${item.clinic}`).join(",")}
      <output aria-label="Clinics">{clinicRows.map((item) => item.clinic_name).join(",")}</output>
      <output aria-label="Profile">{detail.patient?.address ?? ""}</output>
      {error && <p role="alert">{error.message}</p>}
      <button
        type="button"
        onClick={() =>
          void addPatient({
            name: "Sam Example",
            mobile: "98765 00001",
            address: "North Road",
            clinicId: 4,
          })
        }
      >
        Create patient
      </button>
    </div>
  );
}

function renderHarness() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <PatientApiHarness />
    </QueryClientProvider>,
  );
}

describe("patient API integration", () => {
  beforeEach(() => {
    document.cookie = "csrftoken=test-token; path=/";
  });

  it("loads clinics, patient records and profile detail from Django, then submits the selected clinic", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/clinics/") return response(clinics);
      if (url === "/api/patients/19/") return response(patient);
      if (url === "/api/patients/" && init?.method === "POST") return response(patient, 201);
      if (url === "/api/patients/") return response([patient]);
      throw new Error(`Unexpected URL ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    renderHarness();

    expect(await screen.findByText("19:Sam Example:Powai clinic")).toBeInTheDocument();
    expect(screen.getByLabelText("Clinics")).toHaveTextContent("Bandra clinic,Powai clinic");
    expect(await screen.findByLabelText("Profile")).toHaveTextContent("North Road");
    fireEvent.click(screen.getByRole("button", { name: "Create patient" }));

    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(true),
    );
    const createCall = fetchMock.mock.calls.find(
      ([url, init]) => String(url) === "/api/patients/" && init?.method === "POST",
    );
    expect(createCall?.[1]?.body).toBe(
      JSON.stringify({
        patient_name: "Sam Example",
        phone_number: "98765 00001",
        clinic: 4,
        address: "North Road",
      }),
    );
  });

  it("uses the patient search endpoint and exposes API failures", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === "/api/clinics/") return response(clinics);
      if (String(input).startsWith("/api/patients/search/?q=Sam%20Example")) {
        return response({ error: "Search service unavailable" }, 503);
      }
      return response([]);
    });
    vi.stubGlobal("fetch", fetchMock);
    function SearchHarness() {
      const result = usePatients("Sam Example");
      return <p role="status">{result.error?.message ?? "Waiting"}</p>;
    }
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <SearchHarness />
      </QueryClientProvider>,
    );

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Search service unavailable"),
    );
    expect(
      fetchMock.mock.calls.some(([url]) => String(url) === "/api/patients/search/?q=Sam%20Example"),
    ).toBe(true);
  });
});
