import type { AuthResponse, Task, TaskListResponse, TaskStatus } from "@/types";
import { clearAccessToken, getAccessToken, setAccessToken } from "./storage";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

let refreshPromise: Promise<boolean> | null = null;

class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    
    this.status = status;
  }
}

const request = async <T>(
  path: string,
  init?: RequestInit,
  requiresAuth = false,
  retryOnAuthFailure = true,
): Promise<T> => {
  const token = getAccessToken();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(requiresAuth && token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 401 && requiresAuth && retryOnAuthFailure) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return request<T>(path, init, requiresAuth, false);
    }
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new ApiError(response.status, payload?.message ?? "Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
};

export const refreshAccessToken = async (): Promise<boolean> => {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const payload = await request<{ accessToken: string }>("/auth/refresh", {
        method: "POST",
      });
      setAccessToken(payload.accessToken);
      return true;
    } catch {
      clearAccessToken();
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  logout: () =>
    request<void>("/auth/logout", {
      method: "POST",
    }),
};

export const taskApi = {
  list: (params: { page: number; limit: number; search?: string; status?: TaskStatus | "ALL" }) => {
    const query = new URLSearchParams({
      page: String(params.page),
      limit: String(params.limit),
    });

    if (params.search) {
      query.set("search", params.search);
    }
    if (params.status && params.status !== "ALL") {
      query.set("status", params.status);
    }

    return request<TaskListResponse>(`/tasks?${query.toString()}`, undefined, true);
  },
  create: (body: { title: string; description?: string }) =>
    request<Task>(
      "/tasks",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      true,
    ),
  update: (id: number, body: { title?: string; description?: string | null; status?: TaskStatus }) =>
    request<Task>(
      `/tasks/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
      true,
    ),
  remove: (id: number) =>
    request<void>(
      `/tasks/${id}`,
      {
        method: "DELETE",
      },
      true,
    ),
  toggle: (id: number) =>
    request<Task>(
      `/tasks/${id}/toggle`,
      {
        method: "PATCH",
      },
      true,
    ),
};

export { ApiError };
