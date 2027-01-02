import type { Payment } from "../payments/types";

export type DailyCollectionSummary = {
  date: string;
  cash_collection: number;
  online_collection: number;
  total_collection: number;
  transaction_count: number;
  transactions: Payment[];
};
