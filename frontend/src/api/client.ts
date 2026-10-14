/**
 * TrustLine API client — auth-aware fetch wrapper.
 *
 * All server calls go through this module. The token is stored in
 * localStorage and automatically attached as a Bearer header.
 */

import type {
  UserResponse,
  TokenResponse,
  HealthStatus,
  ContactResponse,
  ContactCreate,
  ContactUpdate,
} from "../types";

const API_BASE = "/api";
const TOKEN_KEY = "trustline_token";

class ApiClient {
  /* ---- Token management ---- */

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }

  clearToken(): void {
    localStorage.removeItem(TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  /* ---- Generic request helper ---- */

  async request<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const token = this.getToken();
    const isFormData = options.body instanceof FormData;
    const headers: Record<string, string> = {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...((options.headers as Record<string, string>) || {}),
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    // Auto-clear token on 401 so the UI redirects to login
    if (response.status === 401) {
      this.clearToken();
    }

    if (!response.ok) {
      const body = await response
        .json()
        .catch(() => ({ detail: "Request failed" }));
      throw new Error(body.detail || `HTTP ${response.status}`);
    }

    // 204 No Content — return undefined cast to T
    if (response.status === 204) {
      return undefined as unknown as T;
    }

    return response.json();
  }

  /* ---- Auth endpoints ---- */

  async register(
    email: string,
    password: string,
    displayName: string,
  ): Promise<UserResponse> {
    return this.request<UserResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, display_name: displayName }),
    });
  }

  async login(email: string, password: string): Promise<TokenResponse> {
    return this.request<TokenResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  async getMe(): Promise<UserResponse> {
    return this.request<UserResponse>("/auth/me");
  }

  /* ---- Health ---- */

  async getHealth(): Promise<HealthStatus> {
    return this.request<HealthStatus>("/health");
  }

  /* ---- Contacts (Phase 2) ---- */

  async listContacts(): Promise<ContactResponse[]> {
    return this.request<ContactResponse[]>("/contacts");
  }

  async getContact(contactId: string): Promise<ContactResponse> {
    return this.request<ContactResponse>(`/contacts/${contactId}`);
  }

  async createContact(payload: ContactCreate): Promise<ContactResponse> {
    return this.request<ContactResponse>("/contacts", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async batchCreateContacts(contacts: ContactCreate[]): Promise<{ inserted_count: number; skipped_count: number; errors: string[] }> {
    return this.request<{ inserted_count: number; skipped_count: number; errors: string[] }>("/contacts/batch", {
      method: "POST",
      body: JSON.stringify({ contacts }),
    });
  }

  async updateContact(
    contactId: string,
    payload: ContactUpdate,
  ): Promise<ContactResponse> {
    return this.request<ContactResponse>(`/contacts/${contactId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  async deleteContact(contactId: string): Promise<void> {
    return this.request<void>(`/contacts/${contactId}`, {
      method: "DELETE",
    });
  }

  /* ---- Assessments (Phase 6) ---- */

  async listAssessments(limit = 50, skip = 0): Promise<import("../types").AssessmentListItem[]> {
    return this.request<import("../types").AssessmentListItem[]>(`/assessments?limit=${limit}&skip=${skip}`);
  }

  async getAssessment(assessmentId: string): Promise<import("../types").AssessmentResponse> {
    return this.request<import("../types").AssessmentResponse>(`/assessments/${assessmentId}`);
  }

  async createAssessment(payload: import("../types").AssessmentCreateRequest): Promise<import("../types").AssessmentResponse> {
    return this.request<import("../types").AssessmentResponse>("/assessments", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async createAssessmentAudio(formData: FormData): Promise<import("../types").AssessmentResponse> {
    return this.request<import("../types").AssessmentResponse>("/assessments/audio", {
      method: "POST",
      body: formData,
    });
  }

  async deleteAssessment(assessmentId: string): Promise<void> {
    return this.request<void>(`/assessments/${assessmentId}`, {
      method: "DELETE",
    });
  }
}

export const apiClient = new ApiClient();
