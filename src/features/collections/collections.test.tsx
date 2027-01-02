import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

import { PatientPreviewProvider } from "../patients/patient-preview-context";
import { PaymentPreviewProvider } from "../payments/payment-preview-context";
import { initialPayments } from "../payments/data";
import { initialPatients } from "../patients/data";
import { DailyCollectionPage } from "./pages/DailyCollectionPage";
import { getClinicToday, getDailyCollectionSummary, shiftDate } from "./data";

function renderCollectionPage() {
  return render(
    <PatientPreviewProvider>
      <PaymentPreviewProvider>
        <DailyCollectionPage />
      </PaymentPreviewProvider>
    </PatientPreviewProvider>,
  );
}

describe("daily collections", () => {
  it("aggregates the matching date into cash, online, total, and transaction count", () => {
    const summary = getDailyCollectionSummary(
      initialPayments,
      initialPatients,
      "2026-06-19",
      "Andheri clinic",
    );
    expect(summary.cash_collection).toBe(0);
    expect(summary.online_collection).toBe(950);
    expect(summary.total_collection).toBe(950);
    expect(summary.transaction_count).toBe(2);
    expect(summary.transactions.map((payment) => payment.id)).toEqual([2, 3]);
  });

  it("filters by selected date and clinic and reconciles with included transactions", () => {
    const summary = getDailyCollectionSummary(
      initialPayments,
      initialPatients,
      "2026-06-18",
      "Andheri clinic",
    );
    expect(summary.cash_collection).toBe(250);
    expect(summary.online_collection).toBe(0);
    expect(summary.transaction_count).toBe(1);
    expect(summary.transactions.reduce((sum, payment) => sum + payment.amount, 0)).toBe(
      summary.total_collection,
    );
    expect(
      getDailyCollectionSummary(initialPayments, initialPatients, "2026-06-18", "Other clinic")
        .transaction_count,
    ).toBe(0);
  });

  it("uses the Django clinic timezone for today and keeps date shifts timezone-safe", () => {
    expect(getClinicToday(new Date("2026-06-18T20:00:00.000Z"))).toBe("2026-06-19");
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("renders date-filtered totals and transactions and supports previous/next navigation", () => {
    renderCollectionPage();
    fireEvent.change(screen.getByLabelText("Collection date"), { target: { value: "2026-06-19" } });
    expect(screen.getAllByText("₹950", { exact: true })).toHaveLength(2);
    expect(screen.getAllByText("2 transactions")).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Online" })).toBeInTheDocument();
    expect(screen.getByText("Asha Patel")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Previous date" }));
    expect(screen.getAllByText("₹250", { exact: true })).toHaveLength(3);
    expect(screen.getAllByText("1 transaction")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Next date" }));
    expect(screen.getAllByText("₹950", { exact: true })).toHaveLength(2);
  });

  it("shows an empty state for the default date when no payments exist", () => {
    renderCollectionPage();
    expect(
      screen.getByRole("heading", { name: "No collections for this date" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("₹0", { exact: true })).toHaveLength(3);
  });
});
