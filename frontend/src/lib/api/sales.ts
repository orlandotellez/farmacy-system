/* Sales resource: creation, paginated listing, cancellation, reports and the
   revenue trend series used by the dashboard charts. */

import { apiRequest, type Paginated } from "./client";
import type {
  RevenueTrendItem,
  RevenueTrendQuery,
  Sale,
  SalePayload,
  SaleQuery,
  SaleReport,
  SaleReportQuery,
} from "./types";

export const salesApi = {
  list(query: SaleQuery = {}): Promise<Paginated<Sale>> {
    return apiRequest<Paginated<Sale>>("/sales", { query });
  },

  getById(id: string): Promise<Sale> {
    return apiRequest<Sale>(`/sales/${encodeURIComponent(id)}`);
  },

  create(payload: SalePayload): Promise<Sale> {
    return apiRequest<Sale>("/sales", { method: "POST", body: payload });
  },

  cancel(id: string, reason: string): Promise<Sale> {
    return apiRequest<Sale>(`/sales/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      body: { reason },
    });
  },

  report(query: SaleReportQuery = {}): Promise<SaleReport> {
    return apiRequest<SaleReport>("/sales/report", { query });
  },

  revenueTrend(query: RevenueTrendQuery): Promise<RevenueTrendItem[]> {
    return apiRequest<RevenueTrendItem[]>("/sales/revenue-trend", { query });
  },
};
