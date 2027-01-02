import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useTreatmentMutations, useTreatmentSessions } from "./treatment-api";

const session = {
  id: 17,
  patient: 42,
  treatment_date: "2026-10-11",
  description: "Mobility exercise",
  status: "scheduled" as const,
  session_charge: "325.50",
  created_at: "2026-10-11T10:00:00Z",
  updated_at: "2026-10-11T10:00:00Z",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function createClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function SessionHarness({ patientIds = ["42"] }: { patientIds?: string[] }) {
  const query = useTreatmentSessions(patientIds);
  const mutations = useTreatmentMutations();
  return (
    <div>
      {query.isLoading && <p role="status">Loading treatment sessions</p>}
      {query.error && <p role="alert">{query.error.message}</p>}
      {!query.isLoading && !query.error && query.sessions.length === 0 && (
        <p>No treatment sessions</p>
      )}
      {mutations.createError && <p role="alert">{mutations.createError.message}</p>}
      {query.sessions.map((item) => (
        <p key={item.id}>
          {item.description} · {item.patient} · {item.status}
        </p>
      ))}
      <button
        onClick={() =>
          void mutations
            .createSession({
              patient: "42",
              treatment_date: "2026-10-12",
              description: "Balance training",
              status: "scheduled",
              session_charge: 200,
            })
            .catch(() => undefined)
        }
      >
        Create session
      </button>
      <button onClick={() => void mutations.updateStatus(17, "completed").catch(() => undefined)}>
        Complete session
      </button>
      <button onClick={() => void mutations.updateStatus(17, "cancelled").catch(() => undefined)}>
        Cancel session
      </button>
    </div>
  );
}

function renderHarness(client = createClient(), patientIds?: string[]) {
  return {
    client,
    ...render(
      <QueryClientProvider client={client}>
        <SessionHarness {...(patientIds ? { patientIds } : {})} />
      </QueryClientProvider>,
    ),
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("treatment API integration", () => {
  it("lists real sessions through the patient-scoped endpoint and maps the patient association", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([session]));
    vi.stubGlobal("fetch", fetchMock);
    renderHarness();

    expect(await screen.findByText("Mobility exercise · 42 · scheduled")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/treatments/?patient_id=42",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("posts the selected real patient ID and invalidates treatment queries", async () => {
    document.cookie = "csrftoken=test-csrf";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([session]))
      .mockResolvedValueOnce(response({ ...session, id: 18, description: "Balance training" }, 201))
      .mockResolvedValueOnce(
        response([{ ...session }, { ...session, id: 18, description: "Balance training" }]),
      );
    vi.stubGlobal("fetch", fetchMock);
    const client = createClient();
    client.setQueryData(["payments", "summary", "42"], {
      total_paid: 100,
      outstanding_balance: 225.5,
    });
    client.setQueryData(["admin", "dashboard", "summary"], { total_outstanding: 225.5 });
    client.setQueryData(["admin", "dashboard", "outstanding-payments"], []);
    client.setQueryData(["admin", "dashboard", "clinic-performance"], []);
    const { client: renderedClient } = renderHarness(client);
    await screen.findByText("Mobility exercise · 42 · scheduled");

    fireEvent.click(screen.getByRole("button", { name: "Create session" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    const postCall = fetchMock.mock.calls[1];
    expect(postCall?.[0]).toBe("/api/treatments/");
    expect(JSON.parse(String((postCall?.[1] as RequestInit).body))).toEqual({
      patient: 42,
      treatment_date: "2026-10-12",
      description: "Balance training",
      status: "scheduled",
      session_charge: 200,
    });
    expect(renderedClient.getQueryState(["treatments", "patients", "42"])?.isInvalidated).toBe(
      false,
    );
    expect(renderedClient.getQueryState(["payments", "summary", "42"])?.isInvalidated).toBe(true);
    expect(renderedClient.getQueryState(["admin", "dashboard", "summary"])?.isInvalidated).toBe(
      true,
    );
    expect(
      renderedClient.getQueryState(["admin", "dashboard", "outstanding-payments"])?.isInvalidated,
    ).toBe(true);
    expect(
      renderedClient.getQueryState(["admin", "dashboard", "clinic-performance"])?.isInvalidated,
    ).toBe(true);
  });

  it("patches a supported status and refetches session data", async () => {
    document.cookie = "csrftoken=test-csrf";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([session]))
      .mockResolvedValueOnce(response({ ...session, status: "completed" }))
      .mockResolvedValueOnce(response([{ ...session, status: "completed" }]))
      .mockResolvedValueOnce(response({ ...session, status: "cancelled" }))
      .mockResolvedValueOnce(response([{ ...session, status: "cancelled" }]));
    vi.stubGlobal("fetch", fetchMock);
    const client = createClient();
    client.setQueryData(["payments", "summary", "42"], {
      total_paid: 100,
      outstanding_balance: 225.5,
    });
    client.setQueryData(["payments", "patients", "42"], []);
    client.setQueryData(["admin", "dashboard", "summary"], { total_outstanding: 225.5 });
    client.setQueryData(["admin", "dashboard", "outstanding-payments"], []);
    client.setQueryData(["admin", "dashboard", "clinic-performance"], []);
    renderHarness(client);
    await screen.findByText("Mobility exercise · 42 · scheduled");

    fireEvent.click(screen.getByRole("button", { name: "Complete session" }));

    await screen.findByText("Mobility exercise · 42 · completed");
    const patchCall = fetchMock.mock.calls[1];
    expect(patchCall?.[0]).toBe("/api/treatments/17/");
    expect(JSON.parse(String((patchCall?.[1] as RequestInit).body))).toEqual({
      status: "completed",
    });

    fireEvent.click(screen.getByRole("button", { name: "Cancel session" }));
    await screen.findByText(/Mobility exercise.*cancelled/);
    expect(client.getQueryState(["payments", "summary", "42"])?.isInvalidated).toBe(true);
    expect(client.getQueryState(["payments", "patients", "42"])?.isInvalidated).toBe(false);
    expect(client.getQueryState(["admin", "dashboard", "summary"])?.isInvalidated).toBe(true);
    expect(
      client.getQueryState(["admin", "dashboard", "outstanding-payments"])?.isInvalidated,
    ).toBe(true);
    expect(client.getQueryState(["admin", "dashboard", "clinic-performance"])?.isInvalidated).toBe(
      true,
    );
  });

  it("shows API validation errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          response({ session_charge: ["Ensure this value is greater than or equal to 0."] }, 400),
        ),
    );
    renderHarness();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ensure this value is greater than or equal to 0.",
    );
  });

  it("shows validation errors returned when creating a session", async () => {
    document.cookie = "csrftoken=test-csrf";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([session]))
      .mockResolvedValueOnce(response({ patient: ["Invalid patient."] }, 400));
    vi.stubGlobal("fetch", fetchMock);
    renderHarness();
    await screen.findByText("Mobility exercise · 42 · scheduled");

    fireEvent.click(screen.getByRole("button", { name: "Create session" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid patient.");
  });

  it("shows loading and empty states from the query hook", async () => {
    let resolveRequest!: (value: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockReturnValue(
        new Promise<Response>((resolve) => {
          resolveRequest = resolve;
        }),
      ),
    );
    renderHarness();
    expect(screen.getByRole("status")).toHaveTextContent("Loading treatment sessions");

    await act(async () => resolveRequest(response([])));
    expect(await screen.findByText("No treatment sessions")).toBeInTheDocument();
  });
});
