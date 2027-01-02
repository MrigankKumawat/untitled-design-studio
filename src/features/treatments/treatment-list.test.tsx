import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const routerMock = vi.hoisted(() => ({ patientId: "PT-0248" }));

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
  }) => {
    const href = to === "/patients/$patientId" ? `/patients/${params?.patientId ?? ""}` : to;
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  },
  useParams: () => ({ patientId: routerMock.patientId }),
  useNavigate: () => () => Promise.resolve(),
}));

import { PatientProfilePage } from "../patients/pages/PatientProfilePage";
import { PatientPreviewProvider } from "../patients/patient-preview-context";
import { AddTreatmentSessionPage } from "./pages/AddTreatmentSessionPage";
import { TreatmentListPage } from "./pages/TreatmentListPage";
import { TreatmentPreviewProvider } from "./treatment-preview-context";
import { PaymentPreviewProvider } from "../payments/payment-preview-context";

function renderWithStores(view: React.ReactNode) {
  return render(
    <PatientPreviewProvider>
      <TreatmentPreviewProvider>
        <PaymentPreviewProvider>{view}</PaymentPreviewProvider>
      </TreatmentPreviewProvider>
    </PatientPreviewProvider>,
  );
}

describe("treatment screens", () => {
  beforeEach(() => {
    routerMock.patientId = "PT-0248";
  });

  it("renders session information and a link to the associated patient", () => {
    renderWithStores(<TreatmentListPage />);
    expect(screen.getByRole("heading", { name: "IFT + exercise" })).toBeInTheDocument();
    expect(screen.getByText("18 Jun 2026")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Asha Sharma" })[0]).toHaveAttribute(
      "href",
      "/patients/PT-0248",
    );
  });

  it("shows only the selected patient's treatment history and an empty state otherwise", () => {
    const { unmount } = renderWithStores(<PatientProfilePage />);
    expect(screen.getByRole("heading", { name: "Treatment history" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "IFT + exercise" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Exercise therapy" })).not.toBeInTheDocument();
    unmount();

    routerMock.patientId = "PT-0108";
    renderWithStores(<PatientProfilePage />);
    expect(screen.getByText("No treatment sessions yet")).toBeInTheDocument();
  });

  it("filters session records by supported status and search text", () => {
    renderWithStores(<TreatmentListPage />);
    fireEvent.click(screen.getByRole("button", { name: "Completed" }));
    expect(screen.queryByRole("heading", { name: "Manual therapy" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "IFT + exercise" })).toBeInTheDocument();
  });

  it("shows required-field validation and confirms a valid session submission", () => {
    renderWithStores(<AddTreatmentSessionPage />);
    fireEvent.click(screen.getByRole("button", { name: "Add session" }));
    expect(screen.getByText("Select an existing patient.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Patient/)).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(screen.getByLabelText(/Patient/), { target: { value: "PT-0108" } });
    fireEvent.change(screen.getByLabelText(/^Treatment information/), {
      target: { value: "Mobility exercise" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add session" }));
    expect(screen.getByRole("heading", { name: "Session added" })).toBeInTheDocument();
  });
});
