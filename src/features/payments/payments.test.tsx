import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const profileRoute = vi.hoisted(() => ({ patientId: "PT-0248" }));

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

import { initialPatients } from "../patients/data";
import { PatientProfilePage } from "../patients/pages/PatientProfilePage";
import { PatientPreviewProvider } from "../patients/patient-preview-context";
import { initialTreatmentSessions } from "../treatments/data";
import { TreatmentPreviewProvider } from "../treatments/treatment-preview-context";
import { PaymentList } from "./components/PaymentList";
import { calculatePatientOutstandingBalance, initialPayments, validatePayment } from "./data";
import { PaymentPreviewProvider } from "./payment-preview-context";
import { PaymentListPage } from "./pages/PaymentListPage";
import { RecordPaymentPage } from "./pages/RecordPaymentPage";
import { usePayments } from "./use-payments";

const validPayment = {
  patient: "PT-0248",
  amount: 10,
  payment_date: "2026-06-20",
  payment_method: "cash" as const,
  transaction_reference: "",
  notes: "",
};

function PaymentCreationProbe() {
  const { addPayment, payments } = usePayments();
  return (
    <button onClick={() => addPayment({ ...validPayment, patient: "missing" })}>
      Try invalid patient ({payments.length})
    </button>
  );
}

describe("payment management", () => {
  it("validates positive amount, an existing patient, supported methods, and date", () => {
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
    expect(screen.getByText("DEMO-ONLINE-101", { exact: false })).toBeInTheDocument();
    rerender(<PaymentList payments={[]} patients={initialPatients} />);
    expect(screen.getByText("No payments recorded yet")).toBeInTheDocument();
  });

  it("lists/filter payment transactions", () => {
    render(
      <PatientPreviewProvider>
        <PaymentPreviewProvider>
          <PaymentListPage />
        </PaymentPreviewProvider>
      </PatientPreviewProvider>,
    );
    expect(screen.getByRole("heading", { name: "Transactions" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cash" }));
    expect(screen.getByText("1 payment")).toBeInTheDocument();
  });

  it("shows patient-specific history, computed due, and advance credit on profiles", () => {
    const renderProfile = () =>
      render(
        <PatientPreviewProvider>
          <TreatmentPreviewProvider>
            <PaymentPreviewProvider>
              <PatientProfilePage />
            </PaymentPreviewProvider>
          </TreatmentPreviewProvider>
        </PatientPreviewProvider>,
      );
    profileRoute.patientId = "PT-0248";
    const first = renderProfile();
    expect(screen.getByText("₹150", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("DEMO-ONLINE-101", { exact: false })).toBeInTheDocument();
    expect(screen.queryByText("Asha Patel")).not.toBeInTheDocument();
    first.unmount();

    profileRoute.patientId = "PT-0182";
    renderProfile();
    expect(screen.getByRole("heading", { name: "Patient credit" })).toBeInTheDocument();
    expect(screen.getByText("₹150", { exact: true })).toBeInTheDocument();
  });

  it("rejects invalid patient in store and records valid form values", () => {
    const { unmount } = render(
      <PatientPreviewProvider>
        <PaymentPreviewProvider>
          <PaymentCreationProbe />
        </PaymentPreviewProvider>
      </PatientPreviewProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Try invalid patient/ }));
    expect(screen.getByText("Try invalid patient (3)")).toBeInTheDocument();
    unmount();

    render(
      <PatientPreviewProvider>
        <PaymentPreviewProvider>
          <RecordPaymentPage />
        </PaymentPreviewProvider>
      </PatientPreviewProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));
    expect(screen.getByText("Select an existing patient.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Patient/), { target: { value: "PT-0108" } });
    fireEvent.change(screen.getByLabelText("Amount *"), { target: { value: "125.50" } });
    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));
    expect(screen.getByRole("heading", { name: "Payment recorded" })).toBeInTheDocument();
  });
});
