// Test factories and repository mocks for the businesses module.

import { vi } from "vitest"
import type {
  IBusinessEntity,
  IStoreAccessEntity,
  IStoreEntity,
  IStoreTotalsEntity,
  IUserStoreEntity,
} from "../domain/businesses.entities"
import type { IBusinessRepository } from "../domain/businesses.interface"
import type { ISaleHistoryPort } from "../domain/businesses.types"

export function makeBusiness(overrides?: Partial<IBusinessEntity>): IBusinessEntity {
  return {
    id: "business-1",
    name: "Farmacia Central",
    created_at: new Date("2026-01-15T10:00:00Z"),
    updated_at: new Date("2026-01-15T10:00:00Z"),
    ...overrides,
  }
}

export function makeStore(overrides?: Partial<IStoreEntity>): IStoreEntity {
  return {
    id: "store-primary",
    name: "Farmacia Central",
    address: "Av. Principal 123",
    phone: "5555-0101",
    business_id: "business-1",
    is_primary: true,
    deleted_at: undefined,
    ...overrides,
  }
}

export function makeStoreAccess(overrides?: Partial<IStoreAccessEntity>): IStoreAccessEntity {
  return {
    id: "store-primary",
    name: "Farmacia Central",
    address: "Av. Principal 123",
    phone: "5555-0101",
    is_primary: true,
    role: "admin",
    business_id: "business-1",
    business_name: "Farmacia Central",
    is_archived: false,
    archived_at: undefined,
    ...overrides,
  }
}

export function makeMembership(overrides?: Partial<IUserStoreEntity>): IUserStoreEntity {
  return {
    id: "membership-1",
    user_id: "user-1",
    store_id: "store-primary",
    role: "admin",
    is_default: true,
    created_at: new Date("2026-01-15T10:00:00Z"),
    updated_at: new Date("2026-01-15T10:00:00Z"),
    ...overrides,
  }
}

export function makeStoreTotals(overrides?: Partial<IStoreTotalsEntity>): IStoreTotalsEntity {
  return {
    store_id: "store-primary",
    store_name: "Farmacia Central",
    is_primary: true,
    is_archived: false,
    total_sales: 3,
    total_revenue: 30,
    total_expenses: 0,
    ...overrides,
  }
}

export function mockBusinessRepository(overrides?: Partial<IBusinessRepository>): IBusinessRepository {
  return {
    findById: vi.fn().mockResolvedValue(makeBusiness()),
    findByStoreId: vi.fn().mockResolvedValue(makeBusiness()),
    findStoreInfo: vi.fn().mockResolvedValue(makeStore()),
    findStoreInBusiness: vi.fn().mockResolvedValue(makeStore()),
    primaryStoreId: vi.fn().mockResolvedValue("store-primary"),
    findMembership: vi.fn().mockResolvedValue(makeMembership()),
    findDefaultMembership: vi.fn().mockResolvedValue(makeMembership()),
    listStoreAccess: vi.fn().mockResolvedValue([makeStoreAccess()]),
    findStoreAccess: vi.fn().mockResolvedValue(makeStoreAccess()),
    storeNameTaken: vi.fn().mockResolvedValue(false),
    createBusiness: vi.fn().mockResolvedValue(makeBusiness()),
    createStore: vi.fn().mockResolvedValue(makeStore({ id: "store-2", name: "Sucursal Norte", is_primary: false })),
    updateStore: vi.fn().mockResolvedValue(makeStore()),
    archiveStore: vi.fn().mockResolvedValue(true),
    createMembership: vi.fn().mockResolvedValue(makeMembership()),
    seedDefaultCategories: vi.fn().mockResolvedValue(15),
    storeTotals: vi.fn().mockResolvedValue([makeStoreTotals()]),
    ...overrides,
  } as IBusinessRepository
}

export function mockSaleHistoryPort(overrides?: Partial<ISaleHistoryPort>): ISaleHistoryPort {
  return {
    list: vi.fn().mockResolvedValue({ data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 1 } }),
    getById: vi.fn().mockResolvedValue({
      id: "sale-1",
      subtotal: 10,
      total: 10,
      payment_method: "efectivo",
      amount_received: null,
      change_given: null,
      status: "completada",
      cancellation_reason: null,
      cancelled_at: null,
      cancelled_by: null,
      user_id: "user-1",
      user_name: "Administrador",
      client_id: null,
      client_name: null,
      prescription_id: null,
      created_at: "2026-01-15T10:00:00.000Z",
      updated_at: "2026-01-15T10:00:00.000Z",
      items: [],
    }),
    ...overrides,
  } as ISaleHistoryPort
}
