export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api"
).replace(/\/+$/, "");

export interface AdminUserSummary {
  id: string;
  email: string;
  displayName: string;
  role: {
    id: string;
    name: string;
  };
}

export interface AdminSessionData {
  user: AdminUserSummary;
  permissions: string[];
  csrfToken: string;
}

interface ApiEnvelope<T> {
  data: T;
}

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

export class AdminApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
    this.code = code;
  }
}

export function readCsrfToken(): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const prefix = "mbv_admin_csrf=";

  for (const entry of document.cookie.split(";")) {
    const cookie = entry.trim();

    if (cookie.startsWith(prefix)) {
      return decodeURIComponent(cookie.slice(prefix.length));
    }
  }

  return null;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  csrfToken?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (csrfToken) {
    headers.set("X-CSRF-Token", csrfToken);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let body: unknown;

  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const errorBody = body as ApiErrorBody | null;
    throw new AdminApiError(
      response.status,
      errorBody?.error?.code ?? "REQUEST_FAILED",
      errorBody?.error?.message ?? "The request could not be completed.",
    );
  }

  return (body as ApiEnvelope<T>).data;
}

export const adminApi = {
  login(email: string, password: string): Promise<AdminSessionData> {
    return request<AdminSessionData>("/admin/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  me(): Promise<AdminSessionData> {
    return request<AdminSessionData>("/admin/auth/me");
  },

  logout(): Promise<void> {
    return request<void>("/admin/auth/logout", { method: "POST" }, readCsrfToken());
  },

  logoutAll(): Promise<void> {
    return request<void>(
      "/admin/auth/logout-all",
      { method: "POST" },
      readCsrfToken(),
    );
  },

  forgotPassword(email: string): Promise<{ message: string }> {
    return request<{ message: string }>("/admin/auth/password/forgot", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(token: string, password: string): Promise<{ message: string }> {
    return request<{ message: string }>("/admin/auth/password/reset", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    });
  },
};
