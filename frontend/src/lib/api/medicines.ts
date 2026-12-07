/* Medicines resource: paginated listing, barcode lookup and CRUD. */

import { apiRequest, type Paginated } from "./client";
import type {
  Medicine,
  MedicinePayload,
  MedicineQuery,
  MedicineUpdatePayload,
  MessageResponse,
} from "./types";

export const medicinesApi = {
  list(query: MedicineQuery = {}): Promise<Paginated<Medicine>> {
    return apiRequest<Paginated<Medicine>>("/medicines", { query });
  },

  getById(id: string): Promise<Medicine> {
    return apiRequest<Medicine>(`/medicines/${encodeURIComponent(id)}`);
  },

  getByBarcode(barcode: string): Promise<Medicine> {
    return apiRequest<Medicine>(`/medicines/barcode/${encodeURIComponent(barcode)}`);
  },

  create(payload: MedicinePayload): Promise<Medicine> {
    return apiRequest<Medicine>("/medicines", { method: "POST", body: payload });
  },

  update(id: string, payload: MedicineUpdatePayload): Promise<Medicine> {
    return apiRequest<Medicine>(`/medicines/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
  },

  remove(id: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>(`/medicines/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
