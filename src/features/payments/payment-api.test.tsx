import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { usePaymentMutations, usePatientPaymentSummary, usePatientPayments } from "./payment-api";

const payment = {
  id: 31,
  patient: 42,
  amount: "25.75",
  payment_date: "2027-01-02",
  payment_method: "online" as const,
  transaction_reference: "BANK-REF-31",
  notes: "Advance payment",
  created_at: "2027-01-02T10:00:00Z",
  updated_at: "2027-01-02T10:00:00Z",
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

function PaymentHarness({ summaryPatientId = "" }: { summaryPatientId?: string }) {
  const paymentQuery = usePatientPayments(["42"]);
  const summaryQuery = usePatientPaymentSummary(summaryPatientId);
  const mutations = usePaymentMutations();
  return (
    <div>
      {paymentQuery.isLoading && <p role="status">Loading payment history</p>}
      {paymentQuery.error && <p role="alert">{paymentQuery.error.message}</p>}
      {!paymentQuery.isLoading && !paymentQuery.error && paymentQuery.payments.length === 0 && (
        <p>No payments recorded</p>
      )}
      {paymentQuery.payments.map((item) => (
        <p key={item.id}>
          {item.patient} {item.payment_method} {item.amount} {item.transaction_reference}{" "}
          {item.notes}
        </p>
      ))}
      {summaryQuery.isLoading && <p role="status">Loading balance</p>}
      {summaryQuery.summary && (
        <p>
          Paid {summaryQuery.summary.total_paid}; balance {summaryQuery.summary.outstanding_balance}
        </p>
      )}
      {summaryQuery.error && <p role="alert">{summaryQuery.error.message}</p>}
      {mutations.error && <p role="alert">{mutations.error.message}</p>}
      <button
        onClick={() =>
          void mutations
            .createPayment({
              patient: "42",
              amount: 25.75,
              payment_date: "2027-01-02",
              payment_method: "online",
              transaction_reference: "BANK-REF-31",
              notes: "Advance payment",
            })
            .catch(() => undefined)
        }
      >
        Create online payment
      </button>
      <button
        onClick={() =>
          void mutations
            .createPayment({
              patient: "42",
              amount: 10,
              payment_date: "2027-01-03",
              payment_method: "cash",
              transaction_reference: "",
              notes: "",
            })
            .catch(() => undefined)
        }
      >
        Create cash payment
      </button>
    </div>
  );
}

function renderHarness(client = createClient(), summaryPatientId = "") {
  return render(
    <QueryClientProvider client={client}>
      <PaymentHarness summaryPatientId={summaryPatientId} />
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("payment API integration", () => {
  it("loads patient payment history from the patient-scoped endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([payment]));
    vi.stubGlobal("fetch", fetchMock);
    renderHarness();

    expect(
      await screen.findByText(/42 online 25.75 BANK-REF-31 Advance payment/),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/payments/?patient_id=42",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    );
  });

  it("posts cash and online payments with numeric patient association and optional details", async () => {
    document.cookie = "csrftoken=test-csrf";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([payment]))
      .mockResolvedValueOnce(response(payment, 201))
      .mockResolvedValueOnce(response([payment]))
      .mockResolvedValueOnce(
        response({ ...payment, id: 32, payment_method: "cash", amount: "10.00" }, 201),
      )
      .mockResolvedValueOnce(response([payment]));
    vi.stubGlobal("fetch", fetchMock);
    renderHarness();
    await screen.findByText(/42 online 25.75 BANK-REF-31 Advance payment/);

    fireEvent.click(screen.getByRole("button", { name: "Create online payment" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    const onlineBody = JSON.parse(String((fetchMock.mock.calls[1]?.[1] as RequestInit).body));
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/payments/");
    expect(onlineBody).toEqual({
      patient: 42,
      amount: 25.75,
      payment_date: "2027-01-02",
      payment_method: "online",
      transaction_reference: "BANK-REF-31",
      notes: "Advance payment",
    });

    fireEvent.click(screen.getByRole("button", { name: "Create cash payment" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(5));
    expect(JSON.parse(String((fetchMock.mock.calls[3]?.[1] as RequestInit).body))).toEqual({
      patient: 42,
      amount: 10,
      payment_date: "2027-01-03",
      payment_method: "cash",
      transaction_reference: "",
      notes: "",
    });
  });

  it("loads backend payment totals and preserves negative balance as credit", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(
        response({ patient_id: 42, total_paid: "45.00", outstanding_balance: "-10.00" }),
      );
    vi.stubGlobal("fetch", fetchMock);
    renderHarness(createClient(), "42");

    expect(await screen.findByText("Paid 45; balance -10")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/payments/patient/42/summary/",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("shows loading and empty history states", async () => {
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
    expect(screen.getByText("Loading payment history")).toBeInTheDocument();

    await act(async () => resolveRequest(response([])));
    expect(await screen.findByText("No payments recorded")).toBeInTheDocument();
  });

  it("surfaces server validation errors", async () => {
    document.cookie = "csrftoken=test-csrf";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(
        response({ amount: ["Payment amount must be greater than zero."] }, 400),
      );
    vi.stubGlobal("fetch", fetchMock);
    renderHarness();
    await screen.findByText("No payments recorded");

    fireEvent.click(screen.getByRole("button", { name: "Create online payment" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Payment amount must be greater than zero.",
    );
  });
});
