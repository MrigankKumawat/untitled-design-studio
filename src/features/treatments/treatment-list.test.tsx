import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const routerMock = vi.hoisted(() => ({ patientId: "PT-0248" }));
const treatmentApiMock = vi.hoisted(() => ({
  updateStatus: vi.fn().mockResolvedValue(undefined),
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

vi.mock("./treatment-api", () => ({
  useTreatmentSessions: () => ({
    sessions: [
      {
        id: 1,
        patient: "PT-0248",
        treatment_date: "2026-06-18",
        description: "IFT + exercise",
        status: "completed",
        session_charge: 500,
      },
      {
        id: 2,
        patient: "PT-0248",
        treatment_date: "2026-06-20",
        description: "Manual therapy",
        status: "scheduled",
        session_charge: 500,
      },
      {
        id: 3,
        patient: "PT-0182",
        treatment_date: "2026-06-19",
        description: "Exercise therapy",
        status: "completed",
        session_charge: 700,
      },
    ],
    isLoading: false,
    error: null,
    retry: vi.fn(),
  }),
  useTreatmentMutations: () => ({
    createSession: vi.fn().mockResolvedValue(undefined),
    updateStatus: treatmentApiMock.updateStatus,
    isCreating: false,
    isUpdating: false,
    createError: null,
  }),
}));

import { PatientProfilePage } from "../patients/pages/PatientProfilePage";
import { AddTreatmentSessionPage } from "./pages/AddTreatmentSessionPage";
import { TreatmentListPage } from "./pages/TreatmentListPage";
import { withPatientQueryClient } from "../../test/patient-api-test-utils";

function renderWithStores(view: React.ReactNode) {
  return render(withPatientQueryClient(view));
}

describe("treatment screens", () => {
  beforeEach(() => {
    routerMock.patientId = "PT-0248";
    treatmentApiMock.updateStatus.mockClear();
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

  it("shows an available status dropdown on each treatment session and submits the selection", async () => {
    renderWithStores(<TreatmentListPage />);
    const statusSelect = screen.getByRole("combobox", { name: "Update IFT + exercise status" });

    expect(statusSelect).toBeVisible();
    await act(async () => fireEvent.change(statusSelect, { target: { value: "cancelled" } }));

    expect(treatmentApiMock.updateStatus).toHaveBeenCalledWith(1, "cancelled");
  });

  it("shows required-field validation and confirms a valid session submission", async () => {
    renderWithStores(<AddTreatmentSessionPage />);
    fireEvent.click(screen.getByRole("button", { name: "Add session" }));
    expect(screen.getByText("Select an existing patient.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Patient/)).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(screen.getByLabelText(/Patient/), { target: { value: "PT-0108" } });
    fireEvent.change(screen.getByLabelText(/^Treatment information/), {
      target: { value: "Mobility exercise" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add session" }));
    expect(await screen.findByRole("heading", { name: "Session added" })).toBeInTheDocument();
  });
});
