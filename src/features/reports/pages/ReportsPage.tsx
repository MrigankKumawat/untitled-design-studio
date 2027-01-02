import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, CircleDollarSign, CreditCard, Users } from "lucide-react";
import { AdminLayout } from "../../admin/components/AdminLayout";
import { AdminPageHeading, AdminStatCard } from "../../admin/components/AdminDisplay";
import { AdminQueryError, AdminQueryLoading } from "../../admin/components/AdminQueryState";
import { getClinicToday, formatAdminRupees, getReportRange } from "../../admin/data";
import { apiClient } from "../../../lib/api-client";

type Period = "day" | "week" | "month";
const periods: { value: Period; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Last 7 days" },
  { value: "month", label: "Month to date" },
];

export function ReportsPage() {
  const [period, setPeriod] = useState<Period>("week");
  const [endDate, setEndDate] = useState(() => getClinicToday());
  const range = useMemo(() => getReportRange(period, endDate), [period, endDate]);
  const report = useQuery({
    queryKey: ["admin", "reports", period, endDate],
    queryFn: async () => {
      const [treatment, payment, trend] = await Promise.all([
        period === "day"
          ? apiClient.getDailyReport(endDate)
          : period === "week"
            ? apiClient.getWeeklyReport(endDate)
            : apiClient.getMonthlyReport(endDate),
        apiClient.getPaymentReport(range.start, range.end),
        apiClient.getCollectionTrends(range.start, range.end),
      ]);
      return { treatment, payment, trend };
    },
  });
  const trend = report.data?.trend ?? [];
  const maxCollection = Math.max(1, ...trend.map((item) => Number(item.total_collection)));
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="BUSINESS REPORTS"
        title="Reports & analytics"
        description="Daily, weekly, and monthly metrics from the Django report APIs."
      />
      <section className="admin-panel admin-report-controls" aria-label="Report filters">
        <div className="admin-period-tabs" role="group" aria-label="Report period">
          {periods.map((item) => (
            <button
              key={item.value}
              type="button"
              className={
                period === item.value
                  ? "admin-period-button admin-period-button-active"
                  : "admin-period-button"
              }
              aria-pressed={period === item.value}
              onClick={() => setPeriod(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="admin-filter-label">
          {period === "day" ? "Report date" : "End date"}
          <span className="admin-date-field">
            <CalendarDays size={15} />
            <input
              aria-label={period === "day" ? "Report date" : "Report end date"}
              type="date"
              value={endDate}
              onChange={(event) => event.target.value && setEndDate(event.target.value)}
            />
          </span>
        </label>
        <p className="admin-report-range">
          {range.start} through {range.end}
        </p>
      </section>
      {report.isLoading ? (
        <AdminQueryLoading>Loading report data…</AdminQueryLoading>
      ) : report.error ? (
        <AdminQueryError
          message={
            report.error instanceof Error ? report.error.message : "Report data is unavailable."
          }
          retry={() => void report.refetch()}
        />
      ) : (
        report.data && (
          <>
            <section
              className="admin-stats-grid admin-stats-grid-four"
              aria-label="Selected period report"
            >
              <AdminStatCard
                label="Patients treated"
                value={String(report.data.treatment.total_patients_treated)}
                detail="Unique patients with completed sessions"
                icon={<Users size={16} />}
              />
              <AdminStatCard
                label="Completed sessions"
                value={String(report.data.treatment.total_sessions)}
                detail="Cancelled and scheduled sessions excluded"
                icon={<CalendarDays size={16} />}
              />
              <AdminStatCard
                label="Transactions"
                value={String(report.data.payment.total_transactions)}
                detail="Payments dated in this period"
                icon={<CreditCard size={16} />}
              />
              <AdminStatCard
                label="Total collection"
                value={formatAdminRupees(Number(report.data.payment.total_collection))}
                detail={`Cash ${formatAdminRupees(Number(report.data.payment.cash_collection))} · Online ${formatAdminRupees(Number(report.data.payment.online_collection))}`}
                icon={<CircleDollarSign size={16} />}
              />
            </section>
            <section className="admin-panel admin-trend-panel">
              <div className="admin-panel-heading">
                <div>
                  <p className="admin-eyebrow">PAYMENT REPORT</p>
                  <h2>Collection by date</h2>
                </div>
                <span className="admin-trend-total">
                  {formatAdminRupees(Number(report.data.payment.total_collection))}
                </span>
              </div>
              {trend.some((item) => Number(item.total_collection) > 0) ? (
                <div
                  className="admin-trend-chart"
                  role="img"
                  aria-label={`Daily cash and online collection from ${range.start} through ${range.end}`}
                >
                  <div className="admin-trend-bars">
                    {trend.map((item) => {
                      const cash = Number(item.cash_collection);
                      const online = Number(item.online_collection);
                      const total = Number(item.total_collection);
                      return (
                        <div
                          className="admin-trend-column"
                          key={item.date}
                          title={`${item.date}: ${formatAdminRupees(total)}`}
                        >
                          <div
                            className="admin-trend-stack"
                            style={{
                              height: `${Math.max(total > 0 ? 5 : 0, (total / maxCollection) * 100)}%`,
                            }}
                          >
                            <span className="admin-trend-cash" style={{ flexGrow: cash }} />
                            <span className="admin-trend-online" style={{ flexGrow: online }} />
                          </div>
                          <small>{item.date.slice(5)}</small>
                        </div>
                      );
                    })}
                  </div>
                  <div className="admin-trend-legend">
                    <span>
                      <i className="admin-legend-cash" />
                      Cash
                    </span>
                    <span>
                      <i className="admin-legend-online" />
                      Online
                    </span>
                  </div>
                </div>
              ) : (
                <div className="admin-empty-state admin-report-empty">
                  <CircleDollarSign />
                  <h2>No collection transactions in this period</h2>
                  <p>There are no payment transactions within the selected dates.</p>
                </div>
              )}
            </section>
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <p className="admin-eyebrow">BACKEND REPORT CONTRACT</p>
                  <h2>Report coverage</h2>
                </div>
              </div>
              <div className="admin-report-contract-grid">
                <div>
                  <strong>Treatment report</strong>
                  <span>
                    Unique patients treated and completed sessions from the selected daily, weekly,
                    or monthly endpoint.
                  </span>
                </div>
                <div>
                  <strong>Payment report</strong>
                  <span>Transaction count and cash/online sums using payment dates.</span>
                </div>
                <div>
                  <strong>Clinic performance</strong>
                  <span>
                    Network-wide clinic performance is available on the central dashboard and clinic
                    directory.
                  </span>
                </div>
                <div>
                  <strong>Patient activity</strong>
                  <span>
                    The existing report screen does not display patient registration activity.
                  </span>
                </div>
              </div>
            </section>
          </>
        )
      )}
    </AdminLayout>
  );
}
