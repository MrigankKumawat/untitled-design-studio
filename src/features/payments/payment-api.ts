import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "../../lib/api-client";
import type { NewPayment, Payment } from "./types";

const paymentsKey = ["payments"] as const;
const patientPaymentsKey = (patientIds: readonly string[]) =>
  [...paymentsKey, "patients", ...patientIds] as const;
export const patientPaymentSummaryKey = (patientId: string) =>
  [...paymentsKey, "summary", patientId] as const;

function mapPayment(
  record: Awaited<ReturnType<typeof apiClient.getPatientPayments>>[number],
): Payment {
  return {
    id: record.id,
    patient: String(record.patient),
    amount: Number(record.amount),
    payment_date: record.payment_date,
    payment_method: record.payment_method,
    transaction_reference: record.transaction_reference ?? "",
    notes: record.notes ?? "",
  };
}

export async function fetchPatientPayments(patientIds: readonly string[]): Promise<Payment[]> {
  const records = await Promise.all(
    patientIds.map((patientId) => apiClient.getPatientPayments(Number(patientId))),
  );
  return records.flat().map(mapPayment);
}

export function usePatientPayments(patientIds: readonly string[]) {
  const normalizedIds = [...new Set(patientIds)].sort();
  const validIds = normalizedIds.every((patientId) => /^\d+$/.test(patientId));
  const query = useQuery({
    queryKey: patientPaymentsKey(normalizedIds),
    queryFn: () => fetchPatientPayments(normalizedIds),
    enabled: typeof window !== "undefined" && normalizedIds.length > 0 && validIds,
    retry: false,
  });

  return {
    payments: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error ?? null,
    retry: query.refetch,
  };
}

export function usePatientPaymentSummary(patientId: string) {
  const validId = /^\d+$/.test(patientId);
  const query = useQuery({
    queryKey: patientPaymentSummaryKey(patientId),
    queryFn: () => apiClient.getPatientPaymentSummary(Number(patientId)),
    enabled: typeof window !== "undefined" && validId,
    retry: false,
  });

  return {
    summary: query.data
      ? {
          total_paid: Number(query.data.total_paid),
          outstanding_balance: Number(query.data.outstanding_balance),
        }
      : null,
    isLoading: query.isLoading,
    error: query.error ?? null,
    retry: query.refetch,
  };
}

export function usePaymentMutations() {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: (input: NewPayment) =>
      apiClient.createPayment({
        patient: Number(input.patient),
        amount: input.amount,
        payment_date: input.payment_date,
        payment_method: input.payment_method,
        transaction_reference: input.transaction_reference.trim(),
        notes: input.notes,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: paymentsKey });
    },
  });

  return {
    createPayment: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    error: createMutation.error,
  };
}
