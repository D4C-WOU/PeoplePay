import type { UserRole } from "@/lib/auth";

/**
 * The authenticated user returned by the Django backend.
 *
 * Keep the role restricted to UserRole so TypeScript can verify role-based
 * navigation and display labels throughout the dashboard.
 */
export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;

  /**
   * Optional because the current user serializer might not expose this field.
   */
  is_active?: boolean;
}

/**
 * Credentials accepted by the login endpoint.
 *
 * Django's standard username-based authentication uses username and password.
 */
export interface LoginPayload {
  username: string;
  password: string;
}

/**
 * Token response returned by the JWT authentication endpoint.
 */
export interface TokenResponse {
  access: string;
  refresh: string;
}