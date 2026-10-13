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

/* ---- Contact types (Phase 2) ---- */

export interface ContactResponse {
  contact_id: string;
  user_id: string;
  display_name: string;
  relationship: string;
  verified_numbers: string[];
  preferred_channels: string[];
  last_verified_at: string | null;
  verification_method: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContactCreate {
  display_name: string;
  relationship: string;
  verified_numbers: string[];
  preferred_channels?: string[];
  notes?: string;
}

export interface ContactUpdate {
  display_name?: string;
  relationship?: string;
  verified_numbers?: string[];
  preferred_channels?: string[];
  notes?: string;
}
