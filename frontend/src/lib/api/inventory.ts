/* Inventory resource: batch listing with expiry priorities plus medicine stock
   movements, low-stock alerts and per-product history. */

import { apiRequest, type Paginated } from "./client";
import type {
  Batch,
  BatchPayload,
  BatchQuery,
  BatchUpdatePayload,
  InventoryMovement,
  InventoryMovementPayload,
  InventoryQuery,
  LowStockResponse,
} from "./types";

export const batchesApi = {
  list(query: BatchQuery = {}): Promise<Paginated<Batch>> {
    return apiRequest<Paginated<Batch>>("/inventory/batches", { query });
  },

  getById(id: string): Promise<Batch> {
    return apiRequest<Batch>(`/inventory/batches/${encodeURIComponent(id)}`);
  },

  expiring(query: BatchQuery = {}): Promise<Paginated<Batch>> {
    return apiRequest<Paginated<Batch>>("/inventory/batches/expiring", { query });
  },

  expired(query: BatchQuery = {}): Promise<Paginated<Batch>> {
    return apiRequest<Paginated<Batch>>("/inventory/batches/expired", { query });
  },

  create(payload: BatchPayload): Promise<Batch> {
    return apiRequest<Batch>("/inventory/batches", { method: "POST", body: payload });
  },

  update(id: string, payload: BatchUpdatePayload): Promise<Batch> {
    return apiRequest<Batch>(`/inventory/batches/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
  },
};

export const inventoryApi = {
  list(query: InventoryQuery = {}): Promise<Paginated<InventoryMovement>> {
    return apiRequest<Paginated<InventoryMovement>>("/inventory", { query });
  },

  lowStock(): Promise<LowStockResponse> {
    return apiRequest<LowStockResponse>("/inventory/low-stock");
  },

  byProduct(medicineId: string): Promise<Paginated<InventoryMovement>> {
    return apiRequest<Paginated<InventoryMovement>>(
      `/inventory/product/${encodeURIComponent(medicineId)}`,
    );
  },

  create(payload: InventoryMovementPayload): Promise<InventoryMovement> {
    return apiRequest<InventoryMovement>("/inventory", { method: "POST", body: payload });
  },
};
