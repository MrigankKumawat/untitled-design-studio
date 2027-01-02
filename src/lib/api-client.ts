export type AdminProfile = {
  id: number;
  username: string;
  email: string;
  is_staff: boolean;
  is_superuser: boolean;
};

export type ClinicRecord = {
  id: number;
  clinic_name: string;
  address: string;
  contact_number: string;
  assigned_staff: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type NewClinicRecord = Pick<ClinicRecord, "clinic_name" | "contact_number"> &
  Partial<Pick<ClinicRecord, "address" | "assigned_staff">>;

export type ClinicUpdate = Partial<
  Pick<ClinicRecord, "clinic_name" | "contact_number" | "address" | "assigned_staff" | "is_active">
>;

export type PatientRecord = {
  id: number;
  patient_name: string;
  phone_number: string;
  clinic: number;
  address: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
};

export type NewPatientRecord = Pick<
  PatientRecord,
  "patient_name" | "phone_number" | "clinic" | "address"
>;

export type PatientUpdate = Partial<
  Pick<PatientRecord, "patient_name" | "phone_number" | "address">
>;

export type TreatmentSessionRecord = {
  id: number;
  patient: number;
  treatment_date: string;
  description: string;
  status: "scheduled" | "completed" | "cancelled";
  session_charge: string | number;
  created_at: string;
  updated_at: string;
};

export type NewTreatmentSessionRecord = Pick<
  TreatmentSessionRecord,
  "patient" | "treatment_date" | "description" | "status" | "session_charge"
>;

export type TreatmentSessionUpdate = Partial<
  Pick<TreatmentSessionRecord, "treatment_date" | "description" | "status" | "session_charge">
>;

export type PaymentRecord = {
  id: number;
  patient: number;
  amount: string | number;
  payment_date: string;
  payment_method: "cash" | "online";
  transaction_reference: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type NewPaymentRecord = Pick<
  PaymentRecord,
  "patient" | "amount" | "payment_date" | "payment_method" | "transaction_reference" | "notes"
>;

export type PatientPaymentSummaryRecord = {
  patient_id: number;
  total_paid: string | number;
  outstanding_balance: string | number;
};

export type ClinicDailyCollectionRecord = {
  clinic_id: number;
  clinic_name: string;
  cash_collection: string | number;
  online_collection: string | number;
  total_collection: string | number;
};

export type DashboardSummaryRecord = {
  total_clinics: number;
  total_patients: number;
  total_collections: string | number;
  total_outstanding: string | number;
};

export type ClinicPerformanceRecord = {
  clinic_id: number;
  clinic_name: string;
  total_patients: number;
  total_sessions: number;
  total_collection: string | number;
};

export type OutstandingPaymentRecord = {
  patient_id: number;
  patient_name: string;
  clinic_id: number;
  outstanding_balance: string | number;
};

export type TreatmentPeriodReportRecord = {
  report_date?: string;
  start_date?: string;
  end_date?: string;
  total_patients_treated: number;
  total_sessions: number;
  cash_collection: string | number;
  online_collection: string | number;
  total_collection: string | number;
};

export type PaymentReportRecord = {
  total_transactions: number;
  cash_collection: string | number;
  online_collection: string | number;
  total_collection: string | number;
};

export type CollectionTrendRecord = {
  date: string;
  cash_collection: string | number;
  online_collection: string | number;
  total_collection: string | number;
};

export type PatientActivityReportRecord = {
  start_date: string;
  end_date: string;
  total_patients_registered: number;
  total_patients_treated: number;
  total_sessions: number;
};

type ApiErrorBody = {
  detail?: unknown;
  error?: unknown;
  [key: string]: unknown;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: ApiErrorBody,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const configuredBaseUrl = import.meta.env["VITE_API_BASE_URL"]?.trim() ?? "";
const apiBaseUrl = configuredBaseUrl.replace(/\/+$/, "");

function apiUrl(path: string): string {
  return `${apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : null;
}

async function parseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function errorMessage(status: number, body: unknown): string {
  if (typeof body === "object" && body !== null) {
    const record = body as ApiErrorBody;
    for (const value of [record.error, record.detail]) {
      if (typeof value === "string" && value.trim()) return value;
    }
    const firstFieldError = Object.values(record).find(
      (value) => Array.isArray(value) && value.length,
    );
    if (Array.isArray(firstFieldError) && typeof firstFieldError[0] === "string") {
      return firstFieldError[0];
    }
    const firstStringError = Object.values(record).find(
      (value) => typeof value === "string" && value.trim(),
    );
    if (typeof firstStringError === "string") return firstStringError;
  }
  if (typeof body === "string" && body.trim()) return body;
  return `Request failed (${status}).`;
}

export async function initializeCsrf(): Promise<string> {
  const response = await fetch(apiUrl("/api/admin/login/"), {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  const body = await parseJson(response);
  if (!response.ok) {
    throw new ApiError(errorMessage(response.status, body), response.status);
  }

  const tokenFromBody =
    typeof body === "object" && body !== null && "csrfToken" in body
      ? (body as { csrfToken?: unknown }).csrfToken
      : undefined;
  const token = typeof tokenFromBody === "string" ? tokenFromBody : readCookie("csrftoken");
  if (!token) {
    throw new Error("Django did not provide a CSRF token. Check the backend cookie settings.");
  }
  return token;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!new Set(["GET", "HEAD", "OPTIONS", "TRACE"]).has(method)) {
    const csrfToken = readCookie("csrftoken") ?? (await initializeCsrf());
    headers.set("X-CSRFToken", csrfToken);
  }

  let response: Response;
  try {
    response = await fetch(apiUrl(path), { ...options, method, headers, credentials: "include" });
  } catch {
    throw new Error("Could not reach the PhysioFlow API. Check that the Django server is running.");
  }

  const body = await parseJson(response);
  if (!response.ok) {
    throw new ApiError(errorMessage(response.status, body), response.status, body as ApiErrorBody);
  }
  return body as T;
}

export const apiClient = {
  getDashboardSummary() {
    return request<DashboardSummaryRecord>("/api/dashboard/summary/");
  },
  getDashboardClinicPerformance() {
    return request<ClinicPerformanceRecord[]>("/api/dashboard/clinic-performance/");
  },
  getOutstandingPayments() {
    return request<OutstandingPaymentRecord[]>("/api/dashboard/outstanding-payments/");
  },
  getClinics() {
    return request<ClinicRecord[]>("/api/clinics/");
  },
  getClinic(clinicId: number | string) {
    return request<ClinicRecord>(`/api/clinics/${encodeURIComponent(String(clinicId))}/`);
  },
  createClinic(clinic: NewClinicRecord) {
    return request<ClinicRecord>("/api/clinics/", {
      method: "POST",
      body: JSON.stringify(clinic),
    });
  },
  updateClinic(clinicId: number | string, update: ClinicUpdate) {
    return request<ClinicRecord>(`/api/clinics/${encodeURIComponent(String(clinicId))}/`, {
      method: "PATCH",
      body: JSON.stringify(update),
    });
  },
  getDailyReport(date: string) {
    return request<TreatmentPeriodReportRecord>(
      `/api/reports/daily/?date=${encodeURIComponent(date)}`,
    );
  },
  getWeeklyReport(endDate: string) {
    return request<TreatmentPeriodReportRecord>(
      `/api/reports/weekly/?end_date=${encodeURIComponent(endDate)}`,
    );
  },
  getMonthlyReport(endDate: string) {
    return request<TreatmentPeriodReportRecord>(
      `/api/reports/monthly/?end_date=${encodeURIComponent(endDate)}`,
    );
  },
  getPatientActivityReport(startDate: string, endDate: string, clinicId?: number) {
    const query = new URLSearchParams({ start_date: startDate, end_date: endDate });
    if (clinicId !== undefined) query.set("clinic_id", String(clinicId));
    return request<PatientActivityReportRecord>(`/api/reports/patient-activity/?${query}`);
  },
  getPaymentReport(startDate: string, endDate: string) {
    return request<PaymentReportRecord>(
      `/api/reports/payments/?start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`,
    );
  },
  getCollectionTrends(startDate: string, endDate: string) {
    return request<CollectionTrendRecord[]>(
      `/api/reports/collection-trends/?start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`,
    );
  },
  getPatients() {
    return request<PatientRecord[]>("/api/patients/");
  },
  searchPatients(query: string) {
    return request<PatientRecord[]>(`/api/patients/search/?q=${encodeURIComponent(query)}`);
  },
  getPatient(patientId: string) {
    return request<PatientRecord>(`/api/patients/${encodeURIComponent(patientId)}/`);
  },
  createPatient(patient: NewPatientRecord) {
    return request<PatientRecord>("/api/patients/", {
      method: "POST",
      body: JSON.stringify(patient),
    });
  },
  updatePatient(patientId: number | string, update: PatientUpdate) {
    return request<PatientRecord>(`/api/patients/${encodeURIComponent(String(patientId))}/`, {
      method: "PATCH",
      body: JSON.stringify(update),
    });
  },
  getTreatmentSessions(patientId: number) {
    return request<TreatmentSessionRecord[]>(
      `/api/treatments/?patient_id=${encodeURIComponent(String(patientId))}`,
    );
  },
  createTreatmentSession(session: NewTreatmentSessionRecord) {
    return request<TreatmentSessionRecord>("/api/treatments/", {
      method: "POST",
      body: JSON.stringify(session),
    });
  },
  updateTreatmentSession(sessionId: number, update: TreatmentSessionUpdate) {
    return request<TreatmentSessionRecord>(
      `/api/treatments/${encodeURIComponent(String(sessionId))}/`,
      {
        method: "PATCH",
        body: JSON.stringify(update),
      },
    );
  },
  getPatientPayments(patientId: number) {
    return request<PaymentRecord[]>(
      `/api/payments/?patient_id=${encodeURIComponent(String(patientId))}`,
    );
  },
  createPayment(payment: NewPaymentRecord) {
    return request<PaymentRecord>("/api/payments/", {
      method: "POST",
      body: JSON.stringify(payment),
    });
  },
  getPatientPaymentSummary(patientId: number) {
    return request<PatientPaymentSummaryRecord>(
      `/api/payments/patient/${encodeURIComponent(String(patientId))}/summary/`,
    );
  },
  getClinicDailyCollection(clinicId: number, date: string) {
    return request<ClinicDailyCollectionRecord>(
      `/api/collections/clinic/${encodeURIComponent(String(clinicId))}/?date=${encodeURIComponent(date)}`,
    );
  },
  login(username: string, password: string) {
    return request<{ message: string; username: string }>("/api/admin/login/", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },
  logout() {
    return request<{ message: string }>("/api/admin/logout/", { method: "POST" });
  },
  getAdminProfile() {
    return request<AdminProfile>("/api/admin/profile/");
  },
};
