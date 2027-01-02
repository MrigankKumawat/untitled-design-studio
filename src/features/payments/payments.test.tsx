import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const profileRoute = vi.hoisted(() => ({ patientId: "PT-0248" }));
const paymentApiMock = vi.hoisted(() => ({
  createPayment: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    children,
    ...props
  }: {
    to: string;
    params?: { patientId?: string };
    children: React.ReactNode;
  }) => (
    <a
      href={to === "/patients/$patientId" ? `/patients/${params?.patientId ?? ""}` : to}
      {...props}
    >
      {children}
    </a>
  ),
  useNavigate: () => () => Promise.resolve(),
  useParams: () => ({ patientId: profileRoute.patientId }),
}));

vi.mock("./payment-api", () => ({
  usePatientPayments: (patientIds: string[]) => ({
    payments: [
      {
        id: 1,
        patient: "PT-0248",
        amount: 250,
        payment_date: "2026-06-18",
        payment_method: "cash",
        transaction_reference: "",
        notes: "",
      },
      {
        id: 2,
        patient: "PT-0248",
        amount: 100,
        payment_date: "2026-06-19",
        payment_method: "online",
        transaction_reference: "TEST-ONLINE-101",
        notes: "Advance for next visit",
      },
      {
        id: 3,
        patient: "PT-0182",
        amount: 850,
        payment_date: "2026-06-19",
        payment_method: "online",
        transaction_reference: "TEST-ONLINE-202",
        notes: "Patient advance",
      },
    ].filter((payment) => patientIds.some((patientId) => patientId === payment.patient)),
    isLoading: false,
    error: null,
    retry: vi.fn(),
  }),
  usePatientPaymentSummary: (patientId: string) => ({
    summary:
      patientId === "PT-0182"
        ? { total_paid: 850, outstanding_balance: -150 }
        : { total_paid: 350, outstanding_balance: 150 },
    isLoading: false,
    error: null,
    retry: vi.fn(),
  }),
  usePaymentMutations: () => ({
    createPayment: paymentApiMock.createPayment,
    isCreating: false,
    error: null,
  }),
}));

import { PatientProfilePage } from "../patients/pages/PatientProfilePage";
import { PaymentList } from "./components/PaymentList";
import { calculatePatientOutstandingBalance, validatePayment } from "./data";
import { PaymentListPage } from "./pages/PaymentListPage";
import { RecordPaymentPage } from "./pages/RecordPaymentPage";
import { withPatientQueryClient } from "../../test/patient-api-test-utils";
import {
  initialPatients,
  initialPayments,
  initialTreatmentSessions,
} from "../../test/record-fixtures";

describe("payment management", () => {
  it("validates positive amount, an existing patient, supported methods, and date", () => {
    const validPayment = {
      patient: "PT-0248",
      amount: 10,
      payment_date: "2026-06-20",
      payment_method: "cash" as const,
      transaction_reference: "",
      notes: "",
    };
    expect(validatePayment(validPayment, initialPatients)).toEqual({});
    expect(validatePayment({ ...validPayment, amount: 0 }, initialPatients).amount).toBeTruthy();
    expect(
      validatePayment({ ...validPayment, patient: "missing" }, initialPatients).patient,
    ).toBeTruthy();
    expect(
      validatePayment({ ...validPayment, payment_method: "card" as never }, initialPatients)
        .payment_method,
    ).toBeTruthy();
    expect(
      validatePayment({ ...validPayment, payment_date: "2026-02-30" }, initialPatients)
        .payment_date,
    ).toBeTruthy();
  });

  it("calculates due from completed charges and permits advance credit", () => {
    expect(
      calculatePatientOutstandingBalance(initialTreatmentSessions, initialPayments, "PT-0248"),
    ).toBe(150);
    expect(
      calculatePatientOutstandingBalance(initialTreatmentSessions, initialPayments, "PT-0182"),
    ).toBe(-150);
    expect(
      calculatePatientOutstandingBalance(initialTreatmentSessions, initialPayments, "PT-0108"),
    ).toBe(0);
  });

  it("renders payment list and its empty state", () => {
    const { rerender } = render(
      <PaymentList payments={initialPayments} patients={initialPatients} />,
    );
    expect(screen.getAllByText("Asha Sharma")).toHaveLength(2);
    expect(screen.getByText("TEST-ONLINE-101", { exact: false })).toBeInTheDocument();
    rerender(<PaymentList payments={[]} patients={initialPatients} />);
    expect(screen.getByText("No payments recorded yet")).toBeInTheDocument();
  });

  it("lists/filter payment transactions", () => {
    render(withPatientQueryClient(<PaymentListPage />));
    expect(screen.getByRole("heading", { name: "Transactions" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cash" }));
    expect(screen.getByText("1 payment")).toBeInTheDocument();
  });

  it("shows patient-specific history, computed due, and advance credit on profiles", () => {
    const renderProfile = () => render(withPatientQueryClient(<PatientProfilePage />));
    profileRoute.patientId = "PT-0248";
    const first = renderProfile();
    expect(screen.getByText("₹150", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("TEST-ONLINE-101", { exact: false })).toBeInTheDocument();
    expect(screen.queryByText("Asha Patel")).not.toBeInTheDocument();
    first.unmount();

    profileRoute.patientId = "PT-0182";
    renderProfile();
    expect(screen.getByRole("heading", { name: "Patient credit" })).toBeInTheDocument();
    expect(screen.getByText("₹150", { exact: true })).toBeInTheDocument();
  });

  it("validates and records payment form values", async () => {
    render(withPatientQueryClient(<RecordPaymentPage />));
    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));
    expect(screen.getByText("Select an existing patient.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Patient/), { target: { value: "PT-0108" } });
    fireEvent.change(screen.getByLabelText("Amount *"), { target: { value: "125.50" } });
    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));
    expect(await screen.findByRole("heading", { name: "Payment recorded" })).toBeInTheDocument();
  });
});
