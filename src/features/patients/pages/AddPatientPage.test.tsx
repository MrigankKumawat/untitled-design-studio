import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

import { AddPatientPage } from "./AddPatientPage";

const clinics = [
  {
    id: 2,
    clinic_name: "Bandra clinic",
    address: "",
    contact_number: "",
    assigned_staff: "",
    is_active: true,
    created_at: "",
    updated_at: "",
  },
  {
    id: 4,
    clinic_name: "Powai clinic",
    address: "",
    contact_number: "",
    assigned_staff: "",
    is_active: true,
    created_at: "",
    updated_at: "",
  },
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("patient registration API", () => {
  beforeEach(() => {
    document.cookie = "csrftoken=test-token; path=/";
  });

  it("shows clinics from the API and surfaces backend validation errors", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/clinics/") return jsonResponse(clinics);
      if (url === "/api/patients/" && init?.method === "GET") return jsonResponse([]);
      if (url === "/api/patients/" && init?.method === "POST") {
        return jsonResponse({ phone_number: ["Phone number is invalid."] }, 400);
      }
      throw new Error(`Unexpected request ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <AddPatientPage />
      </QueryClientProvider>,
    );

    const clinicSelect = await screen.findByRole("combobox", { name: "Clinic *" });
    expect(await screen.findByRole("option", { name: "Bandra clinic" })).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: "Powai clinic" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Full name *"), { target: { value: "Sam Example" } });
    fireEvent.change(screen.getByLabelText("Mobile number *"), { target: { value: "9876500001" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Clinic *" }), {
      target: { value: "4" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save patient" }));

    expect(await screen.findByText("Phone number is invalid.")).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(
      ([url, init]) => String(url) === "/api/patients/" && init?.method === "POST",
    );
    expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({
      patient_name: "Sam Example",
      phone_number: "9876500001",
      clinic: 4,
    });
    expect(clinicSelect).toHaveValue("4");
  });
});
