/* Purchases resource: order listing, CRUD while draft or pending, approval,
   batch reception and cancellation. */

import { apiRequest, type Paginated } from "./client";
import type {
  MessageResponse,
  Purchase,
  PurchasePayload,
  PurchaseQuery,
  PurchaseUpdatePayload,
  ReceivePurchasePayload,
} from "./types";

export const purchasesApi = {
  list(query: PurchaseQuery = {}): Promise<Paginated<Purchase>> {
    return apiRequest<Paginated<Purchase>>("/purchases", { query });
  },

  getById(id: string): Promise<Purchase> {
    return apiRequest<Purchase>(`/purchases/${encodeURIComponent(id)}`);
  },

  create(payload: PurchasePayload): Promise<Purchase> {
    return apiRequest<Purchase>("/purchases", { method: "POST", body: payload });
  },

  update(id: string, payload: PurchaseUpdatePayload): Promise<Purchase> {
    return apiRequest<Purchase>(`/purchases/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
  },

  approve(id: string): Promise<Purchase> {
    return apiRequest<Purchase>(`/purchases/${encodeURIComponent(id)}/approve`, { method: "POST" });
  },

  receive(id: string, payload: ReceivePurchasePayload): Promise<Purchase> {
    return apiRequest<Purchase>(`/purchases/${encodeURIComponent(id)}/receive`, {
      method: "POST",
      body: payload,
    });
  },

  cancel(id: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>(`/purchases/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
    });
  },
};
