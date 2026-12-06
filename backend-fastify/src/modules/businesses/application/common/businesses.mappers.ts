// Response mappers of the businesses module.

import type {
  ICatalogCloneOutcome,
  IConsolidatedTotalsEntity,
  IManagedStoreEntity,
  IStoreAccessEntity,
  IStoreTotalsEntity,
} from "../../domain/businesses.entities"
import type {
  ICloneCatalogResponse,
  IConsolidatedStoreResponse,
  IManagedStoreResponse,
  IStoreAccessResponse,
} from "../../domain/businesses.types"

export function mapStoreAccessToResponse(access: IStoreAccessEntity): IStoreAccessResponse {
  return {
    id: access.id,
    name: access.name,
    is_primary: access.is_primary,
    role: access.role,
    business_id: access.business_id,
    business_name: access.business_name,
    is_archived: access.is_archived,
    archived_at: access.archived_at?.toISOString() ?? null,
  }
}

export function mapManagedStoreToResponse(managed: IManagedStoreEntity): IManagedStoreResponse {
  return {
    id: managed.store.id,
    name: managed.store.name,
    address: managed.store.address ?? null,
    phone: managed.store.phone ?? null,
    is_primary: managed.store.is_primary,
    business_id: managed.business.id,
    business_name: managed.business.name,
  }
}

export function mapCloneOutcomeToResponse(outcome: ICatalogCloneOutcome): ICloneCatalogResponse {
  return {
    created: {
      categories: outcome.created_categories,
      medicines: outcome.created_medicines,
    },
    skipped: {
      medicines: outcome.skipped_medicines,
    },
  }
}

export function mapStoreTotalsToResponse(totals: IStoreTotalsEntity): IConsolidatedStoreResponse {
  return {
    store_id: totals.store_id,
    store_name: totals.store_name,
    is_primary: totals.is_primary,
    is_archived: totals.is_archived,
    total_sales: totals.total_sales,
    total_revenue: totals.total_revenue,
    total_expenses: totals.total_expenses,
  }
}

export function sumStoreTotals(stores: IStoreTotalsEntity[]): IConsolidatedTotalsEntity {
  return stores.reduce<IConsolidatedTotalsEntity>(
    (totals, store) => ({
      total_sales: totals.total_sales + store.total_sales,
      total_revenue: totals.total_revenue + store.total_revenue,
      total_expenses: totals.total_expenses + store.total_expenses,
    }),
    { total_sales: 0, total_revenue: 0, total_expenses: 0 },
  )
}
