// Entities and write payloads of the businesses module: business, store, membership, branch access,
// consolidated totals and catalog clone outcome.

import type { Role } from "@/modules/auth/domain/auth.types"

export interface IBusinessEntity {
  id: string
  name: string
  created_at: Date
  updated_at: Date
}

export interface IStoreEntity {
  id: string
  name: string
  address?: string
  phone?: string
  business_id: string
  is_primary: boolean
  deleted_at?: Date
}

export interface IUserStoreEntity {
  id: string
  user_id: string
  store_id: string
  role: Role
  is_default: boolean
  created_at: Date
  updated_at: Date
}

export interface IStoreAccessEntity {
  id: string
  name: string
  address?: string
  phone?: string
  is_primary: boolean
  role: Role
  business_id: string
  business_name: string
  is_archived: boolean
  archived_at?: Date
}

export interface IManagedStoreEntity {
  store: IStoreEntity
  business: IBusinessEntity
}

export interface ISessionScopeEntity {
  store: IStoreEntity
  role: Role
}

export interface IStoreTotalsEntity {
  store_id: string
  store_name: string
  is_primary: boolean
  is_archived: boolean
  total_sales: number
  total_revenue: number
  total_expenses: number
}

export interface IConsolidatedTotalsEntity {
  total_sales: number
  total_revenue: number
  total_expenses: number
}

export interface ICatalogCloneOutcome {
  created_categories: number
  created_medicines: number
  skipped_medicines: number
}

export type CreateStoreData = {
  business_id: string
  name: string
  address?: string | null
  phone?: string | null
  is_primary: boolean
}

export type UpdateStoreData = {
  name?: string
  address?: string | null
  phone?: string | null
}

export type CreateMembershipData = {
  user_id: string
  store_id: string
  role: Role
  is_default: boolean
}
