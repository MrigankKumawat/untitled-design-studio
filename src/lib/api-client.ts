export type AdminProfile = {
  id: number;
  username: string;
  email: string;
  is_staff: boolean;
  is_superuser: boolean;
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
    const firstFieldError = Object.values(record).find((value) => Array.isArray(value) && value.length);
    if (Array.isArray(firstFieldError) && typeof firstFieldError[0] === "string") {
      return firstFieldError[0];
    }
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
