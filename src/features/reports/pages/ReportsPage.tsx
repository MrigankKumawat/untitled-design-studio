import { useMemo, useState } from "react";
import { CalendarDays, CircleDollarSign, CreditCard, Users } from "lucide-react";
import { AdminLayout } from "../../admin/components/AdminLayout";
import { AdminPageHeading, AdminStatCard } from "../../admin/components/AdminDisplay";
import {
  getClinicToday,
  getCollectionTrend,
  getCompletedTreatmentMetrics,
  formatAdminRupees,
  getPaymentReport,
  getReportRange,
} from "../../admin/data";
import { usePayments } from "../../payments/use-payments";
import { useTreatments } from "../../treatments/use-treatments";

type Period = "day" | "week" | "month";
const periods: { value: Period; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Last 7 days" },
  { value: "month", label: "Month to date" },
];

export function ReportsPage() {
  const [period, setPeriod] = useState<Period>("week");
  const [endDate, setEndDate] = useState(() => getClinicToday());
  const { payments } = usePayments();
  const { sessions } = useTreatments();
  const range = useMemo(() => getReportRange(period, endDate), [period, endDate]);
  const treatment = useMemo(
    () => getCompletedTreatmentMetrics(sessions, range.start, range.end),
    [sessions, range],
  );
  const payment = useMemo(
    () => getPaymentReport(payments, range.start, range.end),
    [payments, range],
  );
  const trend = useMemo(
    () => getCollectionTrend(payments, range.start, range.end),
    [payments, range],
  );
  const maxCollection = Math.max(1, ...trend.map((item) => item.total_collection));
  return (
    <AdminLayout>
      <AdminPageHeading
        eyebrow="BUSINESS REPORTS"
        title="Reports & analytics"
        description="Existing backend report metrics summarized from the local preview transactions and sessions."
      />
      <div className="admin-preview-notice">
        <strong>Preview limitation</strong>
        <span>
          Reports are calculated from existing local preview records. Patient registration dates are
          not present in that data, so registration activity is unavailable.
        </span>
      </div>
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
      <section
        className="admin-stats-grid admin-stats-grid-four"
        aria-label="Selected period report"
      >
        <AdminStatCard
          label="Patients treated"
          value={String(treatment.total_patients_treated)}
          detail="Unique patients with completed sessions"
          icon={<Users size={16} />}
        />
        <AdminStatCard
          label="Completed sessions"
          value={String(treatment.total_sessions)}
          detail="Cancelled and scheduled sessions excluded"
          icon={<CalendarDays size={16} />}
        />
        <AdminStatCard
          label="Transactions"
          value={String(payment.total_transactions)}
          detail="Payments dated in this period"
          icon={<CreditCard size={16} />}
        />
        <AdminStatCard
          label="Total collection"
          value={formatAdminRupees(payment.total_collection)}
          detail={`Cash ${formatAdminRupees(payment.cash_collection)} · Online ${formatAdminRupees(payment.online_collection)}`}
          icon={<CircleDollarSign size={16} />}
        />
      </section>
      <section className="admin-panel admin-trend-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="admin-eyebrow">PAYMENT REPORT</p>
            <h2>Collection by date</h2>
          </div>
          <span className="admin-trend-total">{formatAdminRupees(payment.total_collection)}</span>
        </div>
        {trend.some((item) => item.total_collection > 0) ? (
          <div
            className="admin-trend-chart"
            role="img"
            aria-label={`Daily cash and online collection from ${range.start} through ${range.end}`}
          >
            <div className="admin-trend-bars">
              {trend.map((item) => (
                <div
                  className="admin-trend-column"
                  key={item.date}
                  title={`${item.date}: ${formatAdminRupees(item.total_collection)}`}
                >
                  <div
                    className="admin-trend-stack"
                    style={{
                      height: `${Math.max(item.total_collection > 0 ? 5 : 0, (item.total_collection / maxCollection) * 100)}%`,
                    }}
                  >
                    <span className="admin-trend-cash" style={{ flexGrow: item.cash_collection }} />
                    <span
                      className="admin-trend-online"
                      style={{ flexGrow: item.online_collection }}
                    />
                  </div>
                  <small>{item.date.slice(5)}</small>
                </div>
              ))}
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
            <p>
              Collection totals will appear when payment transactions fall within the selected
              dates.
            </p>
          </div>
        )}
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="admin-eyebrow">REPORT CONTRACT</p>
            <h2>Available in this preview</h2>
          </div>
        </div>
        <div className="admin-report-contract-grid">
          <div>
            <strong>Treatment report</strong>
            <span>
              Unique patients and completed session count, matching daily/weekly/monthly backend
              reports.
            </span>
          </div>
          <div>
            <strong>Payment report</strong>
            <span>Transaction count and cash/online sums using payment dates.</span>
          </div>
          <div>
            <strong>Clinic filter</strong>
            <span>
              The backend accepts clinic_id. Current local sample records represent Andheri clinic
              only.
            </span>
          </div>
          <div>
            <strong>Patient activity</strong>
            <span>
              Treated patient and completed session counts are available; registered-patient counts
              need created_at values absent from this sample.
            </span>
          </div>
        </div>
      </section>
    </AdminLayout>
  );
}
