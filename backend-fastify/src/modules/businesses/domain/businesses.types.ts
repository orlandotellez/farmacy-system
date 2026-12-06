// Response contracts of the businesses routes and the receipt of the branch sales history, which is
// served by the existing sales service.

import type { ISaleListResponse, ISaleResponse } from "@/modules/sales/domain/sales.types"
import type { Role } from "@/modules/auth/domain/auth.types"

export interface IStoreAccessResponse {
  id: string
  name: string
  is_primary: boolean
  role: Role
  business_id: string
  business_name: string
  is_archived: boolean
  archived_at: string | null
}

export interface IManagedStoreResponse {
  id: string
  name: string
  address: string | null
  phone: string | null
  is_primary: boolean
  business_id: string
  business_name: string
}

export interface ICloneCatalogResponse {
  created: {
    categories: number
    medicines: number
  }
  skipped: {
    medicines: number
  }
}

export interface IConsolidatedStoreResponse {
  store_id: string
  store_name: string
  is_primary: boolean
  is_archived: boolean
  total_sales: number
  total_revenue: number
  total_expenses: number
}

export interface IConsolidatedTotalsResponse {
  total_sales: number
  total_revenue: number
  total_expenses: number
}

export interface IConsolidatedReportResponse {
  stores: IConsolidatedStoreResponse[]
  totals: IConsolidatedTotalsResponse
}

export type StoreSalesParams = {
  from?: string
  to?: string
  status?: string
  payment_method?: string
  user_id?: string
  search?: string
  min_amount?: number
  min_items?: number
  page?: number
  limit?: number
}

export interface ISaleHistoryPort {
  list(params: StoreSalesParams & { storeId?: string }): Promise<ISaleListResponse>
  getById(id: string, storeId: string): Promise<ISaleResponse>
}

export interface ICreateStorePayload {
  name: string
  address?: string
  phone?: string
}

export interface IUpdateStorePayload {
  name?: string
  address?: string | null
  phone?: string | null
}

export interface ICloneCatalogPayload {
  from_store_id: string
}
