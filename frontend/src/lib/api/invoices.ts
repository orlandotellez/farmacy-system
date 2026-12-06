/* Invoices resource: issuance from a sale, paginated listing, detail and
   cancellation with a mandatory reason. */

import { apiRequest, type Paginated } from "./client";
import type {
  Invoice,
  InvoiceCancelPayload,
  InvoicePayload,
  InvoiceQuery,
} from "./types";

export const invoicesApi = {
  list(query: InvoiceQuery = {}): Promise<Paginated<Invoice>> {
    return apiRequest<Paginated<Invoice>>("/invoices", { query });
  },

  getById(id: string): Promise<Invoice> {
    return apiRequest<Invoice>(`/invoices/${encodeURIComponent(id)}`);
  },

  create(payload: InvoicePayload): Promise<Invoice> {
    return apiRequest<Invoice>("/invoices", { method: "POST", body: payload });
  },

  cancel(id: string, payload: InvoiceCancelPayload): Promise<Invoice> {
    return apiRequest<Invoice>(`/invoices/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      body: payload,
    });
  },
};
