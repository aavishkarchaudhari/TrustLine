/* TrustLine frontend type definitions — mirrors backend schemas. */

export interface UserResponse {
  user_id: string;
  email: string;
  display_name: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  database: string;
}
