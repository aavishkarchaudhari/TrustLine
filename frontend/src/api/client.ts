/**
 * TrustLine API client — auth-aware fetch wrapper.
 *
 * All server calls go through this module. The token is stored in
 * localStorage and automatically attached as a Bearer header.
 */

import type { UserResponse, TokenResponse, HealthStatus } from "../types";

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

  private async request<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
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
}

export const apiClient = new ApiClient();
