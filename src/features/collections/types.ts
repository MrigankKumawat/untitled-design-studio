import type { Payment } from "../payments/types";

export type DailyCollectionSummary = {
  clinic_id: number;
  clinic_name: string;
  date: string;
  cash_collection: number;
  online_collection: number;
  total_collection: number;
  transaction_count: number;
  transactions: Payment[];
};
