import { useQuery } from "@tanstack/react-query";

import { apiClient } from "../../lib/api-client";
import { fetchPatientPayments } from "../payments/payment-api";
import type { DailyCollectionSummary } from "./types";

const dailyCollectionKey = (clinicId: number, date: string, patientIds: readonly string[]) =>
  ["collections", "daily", clinicId, date, ...patientIds] as const;

export function useDailyCollection(
  date: string,
  clinicId: number | null,
  patientIds: readonly string[],
  patientsReady: boolean,
) {
  const normalizedPatientIds = [...new Set(patientIds)].sort();
  const validPatientIds = normalizedPatientIds.every((patientId) => /^\d+$/.test(patientId));
  const query = useQuery({
    queryKey: dailyCollectionKey(clinicId ?? 0, date, normalizedPatientIds),
    queryFn: async (): Promise<DailyCollectionSummary> => {
      if (clinicId === null) throw new Error("Select a clinic to load its collection.");
      const [summary, patientPayments] = await Promise.all([
        apiClient.getClinicDailyCollection(clinicId, date),
        fetchPatientPayments(normalizedPatientIds),
      ]);
      const transactions = patientPayments
        .filter((payment) => payment.payment_date === date)
        .sort((left, right) => left.id - right.id);

      return {
        clinic_id: summary.clinic_id,
        clinic_name: summary.clinic_name,
        date,
        cash_collection: Number(summary.cash_collection),
        online_collection: Number(summary.online_collection),
        total_collection: Number(summary.total_collection),
        transaction_count: transactions.length,
        transactions,
      };
    },
    enabled: typeof window !== "undefined" && clinicId !== null && patientsReady && validPatientIds,
    retry: false,
  });

  return {
    summary: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error ?? null,
    retry: query.refetch,
  };
}
