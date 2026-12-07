/* Auth endpoints: login, session lifecycle, store registration, email
   verification and password recovery. */

import { apiRequest, setAccessToken } from "./client";
import type {
  AuthSessionList,
  EmailPayload,
  ForgotPasswordResponse,
  LoginPayload,
  LoginResponse,
  MessageResponse,
  RefreshResponse,
  RegisterStorePayload,
  RegisterStoreResponse,
  ResetPasswordPayload,
  VerifyEmailPayload,
} from "./types";

export function setTokenFromResponse(response: { accessToken: string }): void {
  setAccessToken(response.accessToken);
}

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  const response = await apiRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: payload,
    skipAuthRetry: true,
  });
  setTokenFromResponse(response);
  return response;
}

export async function logout(): Promise<MessageResponse> {
  const response = await apiRequest<MessageResponse>("/auth/logout", {
    method: "POST",
    body: {},
    skipAuthRetry: true,
  });
  setAccessToken(null);
  return response;
}

export async function refresh(): Promise<RefreshResponse> {
  const response = await apiRequest<RefreshResponse>("/auth/refresh", {
    method: "POST",
    body: {},
    skipAuthRetry: true,
  });
  setTokenFromResponse(response);
  return response;
}

export function getSessions(): Promise<AuthSessionList> {
  return apiRequest<AuthSessionList>("/auth/sessions");
}

export function revokeSession(id: string): Promise<MessageResponse> {
  return apiRequest<MessageResponse>(`/auth/sessions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function registerStore(payload: RegisterStorePayload): Promise<RegisterStoreResponse> {
  const response = await apiRequest<RegisterStoreResponse>("/auth/register-store", {
    method: "POST",
    body: payload,
    skipAuthRetry: true,
  });
  setTokenFromResponse(response);
  return response;
}

export function verifyEmail(payload: VerifyEmailPayload): Promise<MessageResponse> {
  return apiRequest<MessageResponse>("/auth/verify-email", {
    method: "POST",
    body: payload,
    skipAuthRetry: true,
  });
}

export function resendVerification(payload: EmailPayload): Promise<MessageResponse> {
  return apiRequest<MessageResponse>("/auth/resend-verification", {
    method: "POST",
    body: payload,
    skipAuthRetry: true,
  });
}

export function forgotPassword(payload: EmailPayload): Promise<ForgotPasswordResponse> {
  return apiRequest<ForgotPasswordResponse>("/auth/forgot-password", {
    method: "POST",
    body: payload,
    skipAuthRetry: true,
  });
}

export function resetPassword(payload: ResetPasswordPayload): Promise<MessageResponse> {
  return apiRequest<MessageResponse>("/auth/reset-password", {
    method: "POST",
    body: payload,
    skipAuthRetry: true,
  });
}

export const authApi = {
  login,
  logout,
  refresh,
  getSessions,
  revokeSession,
  registerStore,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
};
