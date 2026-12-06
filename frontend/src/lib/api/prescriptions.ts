/* Prescriptions resource: paginated listing, CRUD and pharmacist validation. */

import { apiRequest, type Paginated } from "./client";
import type {
  MessageResponse,
  Prescription,
  PrescriptionPayload,
  PrescriptionQuery,
  PrescriptionUpdatePayload,
  PrescriptionValidatePayload,
} from "./types";

export const prescriptionsApi = {
  list(query: PrescriptionQuery = {}): Promise<Paginated<Prescription>> {
    return apiRequest<Paginated<Prescription>>("/prescriptions", { query });
  },

  getById(id: string): Promise<Prescription> {
    return apiRequest<Prescription>(`/prescriptions/${encodeURIComponent(id)}`);
  },

  create(payload: PrescriptionPayload): Promise<Prescription> {
    return apiRequest<Prescription>("/prescriptions", { method: "POST", body: payload });
  },

  update(id: string, payload: PrescriptionUpdatePayload): Promise<Prescription> {
    return apiRequest<Prescription>(`/prescriptions/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
  },

  validate(
    id: string,
    payload: PrescriptionValidatePayload = {},
  ): Promise<Prescription> {
    return apiRequest<Prescription>(`/prescriptions/${encodeURIComponent(id)}/validate`, {
      method: "POST",
      body: payload,
    });
  },

  remove(id: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>(`/prescriptions/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
