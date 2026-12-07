/* Business resource: the stores of the business, branch switching, store management, catalog
   cloning, the sales of one store and the consolidated report. */

import { apiRequest, type Paginated } from "./client";
import type {
  AuthResponse,
  BusinessStore,
  CloneCatalogPayload,
  CloneCatalogResponse,
  ConsolidatedReport,
  ConsolidatedReportQuery,
  CreateStorePayload,
  ManagedStore,
  Sale,
  StoreSalesQuery,
  SwitchStorePayload,
  UpdateStorePayload,
} from "./types";

export const businessApi = {
  stores(includeArchived = false): Promise<BusinessStore[]> {
    return apiRequest<BusinessStore[]>("/business/stores", {
      query: includeArchived ? { include_archived: true } : undefined,
    });
  },

  switchStore(payload: SwitchStorePayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/switch-store", { method: "POST", body: payload });
  },

  createStore(payload: CreateStorePayload): Promise<ManagedStore> {
    return apiRequest<ManagedStore>("/business/stores", { method: "POST", body: payload });
  },

  updateStore(id: string, payload: UpdateStorePayload): Promise<ManagedStore> {
    return apiRequest<ManagedStore>(`/business/stores/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: payload,
    });
  },

  archiveStore(id: string): Promise<void> {
    return apiRequest<void>(`/business/stores/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  cloneCatalog(id: string, payload: CloneCatalogPayload): Promise<CloneCatalogResponse> {
    return apiRequest<CloneCatalogResponse>(
      `/business/stores/${encodeURIComponent(id)}/clone-catalog`,
      { method: "POST", body: payload },
    );
  },

  storeSales(id: string, query: StoreSalesQuery = {}): Promise<Paginated<Sale>> {
    return apiRequest<Paginated<Sale>>(`/business/stores/${encodeURIComponent(id)}/sales`, {
      query,
    });
  },

  storeSale(id: string, saleId: string): Promise<Sale> {
    return apiRequest<Sale>(
      `/business/stores/${encodeURIComponent(id)}/sales/${encodeURIComponent(saleId)}`,
    );
  },

  consolidatedReport(query: ConsolidatedReportQuery = {}): Promise<ConsolidatedReport> {
    return apiRequest<ConsolidatedReport>("/business/reports/consolidated", { query });
  },
};
