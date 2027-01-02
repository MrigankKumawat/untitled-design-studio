import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "../../lib/api-client";
import { adminDashboardKeys } from "../admin/admin-api";
import { patientPaymentSummaryKey } from "../payments/payment-api";
import type { NewTreatmentSession, TreatmentSession, TreatmentStatus } from "./types";

const treatmentsKey = ["treatments"] as const;
const allPatientSessionsKey = (patientIds: readonly string[]) =>
  [...treatmentsKey, "patients", ...patientIds] as const;

function mapTreatment(
  record: Awaited<ReturnType<typeof apiClient.getTreatmentSessions>>[number],
): TreatmentSession {
  return {
    id: record.id,
    patient: String(record.patient),
    treatment_date: record.treatment_date,
    description: record.description,
    status: record.status,
    session_charge: Number(record.session_charge),
  };
}

async function fetchPatientSessions(patientIds: readonly string[]): Promise<TreatmentSession[]> {
  const records = await Promise.all(
    patientIds.map((patientId) => apiClient.getTreatmentSessions(Number(patientId))),
  );
  return records.flat().map(mapTreatment);
}

export function useTreatmentSessions(patientIds: readonly string[]) {
  const normalizedIds = [...new Set(patientIds)].sort();
  const validIds = normalizedIds.every((patientId) => /^\d+$/.test(patientId));
  const query = useQuery({
    queryKey: allPatientSessionsKey(normalizedIds),
    queryFn: () => fetchPatientSessions(normalizedIds),
    enabled: typeof window !== "undefined" && normalizedIds.length > 0 && validIds,
    retry: false,
  });

  return {
    sessions: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error ?? null,
    retry: query.refetch,
  };
}

export function useTreatmentMutations() {
  const queryClient = useQueryClient();
  const invalidateTreatmentEffects = async (patientId: number) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: treatmentsKey }),
      queryClient.invalidateQueries({ queryKey: patientPaymentSummaryKey(String(patientId)) }),
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.summary }),
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.outstanding }),
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.performance }),
    ]);
  };
  const createMutation = useMutation({
    mutationFn: (input: NewTreatmentSession) =>
      apiClient.createTreatmentSession({
        patient: Number(input.patient),
        treatment_date: input.treatment_date,
        description: input.description,
        status: input.status,
        session_charge: input.session_charge,
      }),
    onSuccess: async (createdSession) => invalidateTreatmentEffects(createdSession.patient),
  });
  const updateMutation = useMutation({
    mutationFn: ({ sessionId, status }: { sessionId: number; status: TreatmentStatus }) =>
      apiClient.updateTreatmentSession(sessionId, { status }),
    onSuccess: async (updatedSession) => invalidateTreatmentEffects(updatedSession.patient),
  });

  return {
    createSession: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    createError: createMutation.error,
    updateStatus: (sessionId: number, status: TreatmentStatus) =>
      updateMutation.mutateAsync({ sessionId, status }),
    isUpdating: updateMutation.isPending,
  };
}
