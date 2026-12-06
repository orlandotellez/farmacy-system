/* Suppliers resource: paginated listing and CRUD. */

import { apiRequest, type Paginated } from "./client";
import type {
  MessageResponse,
  Supplier,
  SupplierPayload,
  SupplierQuery,
  SupplierUpdatePayload,
} from "./types";

export const suppliersApi = {
  list(query: SupplierQuery = {}): Promise<Paginated<Supplier>> {
    return apiRequest<Paginated<Supplier>>("/suppliers", { query });
  },

  getById(id: string): Promise<Supplier> {
    return apiRequest<Supplier>(`/suppliers/${encodeURIComponent(id)}`);
  },

  create(payload: SupplierPayload): Promise<Supplier> {
    return apiRequest<Supplier>("/suppliers", { method: "POST", body: payload });
  },

  update(id: string, payload: SupplierUpdatePayload): Promise<Supplier> {
    return apiRequest<Supplier>(`/suppliers/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
  },

  remove(id: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>(`/suppliers/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
