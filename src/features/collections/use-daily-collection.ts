import { DEMO_CLINIC } from "../patients/data";
import { usePatientPreview } from "../patients/use-patient-preview";
import { usePayments } from "../payments/use-payments";
import { getDailyCollectionSummary } from "./data";

export function useDailyCollection(date: string) {
  const { payments } = usePayments();
  const { patients } = usePatientPreview();
  return getDailyCollectionSummary(payments, patients, date, DEMO_CLINIC);
}
