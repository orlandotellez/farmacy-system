// Service test: store management, listing, catalog clone, branch history and consolidated report.

import { describe, it, expect, vi, beforeEach } from "vitest"
import { BadRequestError } from "@/core/errors/AppError"
import { mockCategoryRepository } from "@/__tests__/helpers"
import { createBusinessService } from "../application/businesses.service"
import type { IBusinessRepository } from "../domain/businesses.interface"
import type { ISaleHistoryPort } from "../domain/businesses.types"
import type { ICategoryRepository } from "@/modules/categories/domain/categories.interface"
import type { IMedicineRepository } from "@/modules/medicines/domain/medicines.interface"
import {
  makeBusiness,
  makeMembership,
  makeStore,
  makeStoreAccess,
  makeStoreTotals,
  mockBusinessRepository,
  mockSaleHistoryPort,
} from "./helpers"

function mockMedicineRepository(overrides?: Partial<IMedicineRepository>): IMedicineRepository {
  return {
    findAll: vi.fn().mockResolvedValue({ medicines: [], total: 0, page: 1, limit: 10 }),
    findById: vi.fn().mockResolvedValue(null),
    findByBarcode: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue({ id: "medicine-cloned", commercial_name: "Clonado", sale_price: 5 }),
    update: vi.fn().mockResolvedValue({}),
    softDelete: vi.fn().mockResolvedValue(undefined),
    updateStock: vi.fn().mockResolvedValue({}),
    ...overrides,
  } as IMedicineRepository
}

describe("BusinessService", () => {
  let repository: IBusinessRepository
  let categories: ICategoryRepository
  let medicines: IMedicineRepository
  let sales: ISaleHistoryPort
  let service: ReturnType<typeof createBusinessService>

  beforeEach(() => {
    repository = mockBusinessRepository()
    categories = mockCategoryRepository()
    medicines = mockMedicineRepository()
    sales = mockSaleHistoryPort()
    service = createBusinessService({ repository, categories, medicines, sales })
  })

  describe("list", () => {
    it("lists only live stores of the user by default", async () => {
      const result = await service.list("user-1", { includeArchived: false })

      expect(repository.listStoreAccess).toHaveBeenCalledWith("user-1", { includeArchived: false })
      expect(result).toEqual([
        {
          id: "store-primary",
          name: "Farmacia Central",
          is_primary: true,
          role: "admin",
          business_id: "business-1",
          business_name: "Farmacia Central",
          is_archived: false,
          archived_at: null,
        },
      ])
    })

    it("includes archived stores when asked and reports their archived marker", async () => {
      const archivedAt = new Date("2026-02-01T00:00:00Z")
      vi.mocked(repository.listStoreAccess).mockResolvedValue([
        makeStoreAccess(),
        makeStoreAccess({
          id: "store-old",
          name: "Sucursal Vieja",
          is_primary: false,
          role: "cajero",
          is_archived: true,
          archived_at: archivedAt,
        }),
      ])

      const result = await service.list("user-1", { includeArchived: true })

      expect(repository.listStoreAccess).toHaveBeenCalledWith("user-1", { includeArchived: true })
      expect(result).toHaveLength(2)
      expect(result[1]).toMatchObject({
        id: "store-old",
        is_archived: true,
        archived_at: archivedAt.toISOString(),
      })
    })
  })

  describe("create", () => {
    it("rejects a manager that is not the admin of the primary store", async () => {
      vi.mocked(repository.findMembership).mockResolvedValue(makeMembership({ role: "cajero" }))

      await expect(
        service.create("user-1", "store-primary", { name: "Sucursal Norte" }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "STORE_MANAGE_FORBIDDEN",
        message: "Solo el administrador de la sucursal principal puede gestionar sucursales",
      })
      expect(repository.createStore).not.toHaveBeenCalled()
    })

    it("rejects the request when the active store has no business", async () => {
      vi.mocked(repository.findByStoreId).mockResolvedValue(null)

      await expect(
        service.create("user-1", "store-x", { name: "Sucursal Norte" }),
      ).rejects.toMatchObject({ code: "STORE_MANAGE_FORBIDDEN" })
    })

    it("rejects a blank name before touching the repository", async () => {
      await expect(service.create("user-1", "store-primary", { name: "   " })).rejects.toThrow(
        BadRequestError,
      )
      expect(repository.createStore).not.toHaveBeenCalled()
    })

    it("rejects a duplicated name inside the business", async () => {
      vi.mocked(repository.storeNameTaken).mockResolvedValue(true)

      await expect(
        service.create("user-1", "store-primary", { name: "Sucursal Norte" }),
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "STORE_NAME_TAKEN",
        message: "A store with this name already exists",
      })
      expect(repository.createStore).not.toHaveBeenCalled()
      expect(repository.createMembership).not.toHaveBeenCalled()
    })

    it("creates a non-primary store with default categories and the admin membership", async () => {
      const result = await service.create("user-1", "store-primary", {
        name: "  Sucursal Norte  ",
        address: "Calle 1",
        phone: "5555-0202",
      })

      expect(repository.createStore).toHaveBeenCalledWith({
        business_id: "business-1",
        name: "Sucursal Norte",
        address: "Calle 1",
        phone: "5555-0202",
        is_primary: false,
      })
      expect(repository.seedDefaultCategories).toHaveBeenCalledWith("store-2")
      expect(repository.createMembership).toHaveBeenCalledWith({
        user_id: "user-1",
        store_id: "store-2",
        role: "admin",
        is_default: false,
      })
      expect(result).toEqual({
        id: "store-2",
        name: "Sucursal Norte",
        address: "Av. Principal 123",
        phone: "5555-0101",
        is_primary: false,
        business_id: "business-1",
        business_name: "Farmacia Central",
      })
    })
  })

  describe("update", () => {
    it("rejects a duplicated name when renaming", async () => {
      vi.mocked(repository.storeNameTaken).mockResolvedValue(true)

      await expect(
        service.update("user-1", "store-primary", "store-2", { name: "Sucursal Norte" }),
      ).rejects.toMatchObject({ code: "STORE_NAME_TAKEN" })
      expect(repository.updateStore).not.toHaveBeenCalled()
    })

    it("rejects an edit of an archived or unknown store as store management forbidden", async () => {
      vi.mocked(repository.updateStore).mockResolvedValue(null)

      await expect(
        service.update("user-1", "store-primary", "store-archived", { name: "Sucursal Renombrada" }),
      ).rejects.toMatchObject({
        statusCode: 403,
        code: "STORE_MANAGE_FORBIDDEN",
        message: "Solo el administrador de la sucursal principal puede gestionar sucursales",
      })
    })

    it("rejects an empty patch on an archived or unknown store as store management forbidden", async () => {
      vi.mocked(repository.findStoreInBusiness).mockResolvedValue(null)

      await expect(
        service.update("user-1", "store-primary", "store-archived", {}),
      ).rejects.toMatchObject({ statusCode: 403, code: "STORE_MANAGE_FORBIDDEN" })
    })

    it("returns the current store without writing when the patch is empty", async () => {
      const result = await service.update("user-1", "store-primary", "store-2", {})

      expect(repository.updateStore).not.toHaveBeenCalled()
      expect(repository.findStoreInBusiness).toHaveBeenCalledWith("business-1", "store-2")
      expect(result.id).toBe("store-primary")
    })

    it("edits the store inside the managed business", async () => {
      const result = await service.update("user-1", "store-primary", "store-2", {
        address: "Calle 2",
        phone: null,
      })

      expect(repository.updateStore).toHaveBeenCalledWith("business-1", "store-2", {
        address: "Calle 2",
        phone: null,
        name: undefined,
      })
      expect(result.business_name).toBe("Farmacia Central")
    })
  })

  describe("archive", () => {
    it("rejects archiving the primary store", async () => {
      await expect(service.archive("user-1", "store-primary", "store-primary")).rejects.toMatchObject({
        statusCode: 409,
        code: "STORE_PRIMARY_ARCHIVE_FORBIDDEN",
        message:
          "No se puede archivar la sucursal principal del negocio: el negocio perdería su identidad y su licencia",
      })
      expect(repository.archiveStore).not.toHaveBeenCalled()
    })

    it("rejects archiving managed by a non-admin role", async () => {
      vi.mocked(repository.findMembership).mockResolvedValue(makeMembership({ role: "cajero" }))

      await expect(
        service.archive("user-1", "store-primary", "store-2"),
      ).rejects.toMatchObject({ code: "STORE_MANAGE_FORBIDDEN" })
      expect(repository.archiveStore).not.toHaveBeenCalled()
    })

    it("archives a non-primary store of the business", async () => {
      vi.mocked(repository.findStoreInBusiness).mockResolvedValue(
        makeStore({ id: "store-2", name: "Sucursal Norte", is_primary: false }),
      )

      await service.archive("user-1", "store-primary", "store-2")

      expect(repository.archiveStore).toHaveBeenCalledWith("business-1", "store-2")
    })
  })

  describe("cloneCatalog", () => {
    it("rejects a source store outside the business", async () => {
      vi.mocked(repository.findStoreInBusiness).mockImplementation(async (_businessId, storeId) =>
        storeId === "store-2" ? makeStore({ id: "store-2", is_primary: false }) : null,
      )

      await expect(
        service.cloneCatalog("user-1", "store-primary", "store-2", { from_store_id: "store-foreign" }),
      ).rejects.toMatchObject({ code: "STORE_MANAGE_FORBIDDEN" })
      expect(categories.create).not.toHaveBeenCalled()
    })

    it("copies categories and medicines without inventory and skips existing rows", async () => {
      vi.mocked(repository.findStoreInBusiness).mockImplementation(async (_businessId, storeId) =>
        makeStore({ id: storeId, is_primary: storeId === "store-primary" }),
      )
      vi.mocked(categories.findAll).mockImplementation(async (params) =>
        params?.storeId === "store-primary"
          ? {
              categories: [
                { id: "cat-source-1", name: "Analgésicos", created_at: new Date(), updated_at: new Date() },
                { id: "cat-source-2", name: "Vitaminas", created_at: new Date(), updated_at: new Date() },
              ],
              total: 2,
              page: 1,
              limit: 10000,
            }
          : {
              categories: [{ id: "cat-target-1", name: "Analgésicos", created_at: new Date(), updated_at: new Date() }],
              total: 1,
              page: 1,
              limit: 10000,
            },
      )
      vi.mocked(categories.create).mockResolvedValue({
        id: "cat-target-2",
        name: "Vitaminas",
        created_at: new Date(),
        updated_at: new Date(),
      })
      vi.mocked(medicines.findAll).mockImplementation(async (params) =>
        params?.storeId === "store-primary"
          ? {
              medicines: [
                { id: "med-1", barcode: "111", commercial_name: "Paracetamol", category_id: "cat-source-1", sale_price: 5, purchase_price: 3, stock: 40, low_stock_threshold: 5, requires_prescription: false, is_controlled: false, active: true, created_at: new Date(), updated_at: new Date() },
                { id: "med-2", barcode: "222", commercial_name: "Vitamina C", category_id: "cat-source-2", sale_price: 8, purchase_price: 4, stock: 12, low_stock_threshold: 5, requires_prescription: false, is_controlled: false, active: true, created_at: new Date(), updated_at: new Date() },
                { id: "med-3", barcode: "111", commercial_name: "Paracetamol duplicado", sale_price: 5, purchase_price: 3, stock: 9, low_stock_threshold: 5, requires_prescription: false, is_controlled: false, active: true, created_at: new Date(), updated_at: new Date() },
              ],
              total: 3,
              page: 1,
              limit: 10000,
            }
          : {
              medicines: [
                { id: "med-target-1", barcode: "111", commercial_name: "Paracetamol", sale_price: 5, purchase_price: 3, stock: 7, low_stock_threshold: 5, requires_prescription: false, is_controlled: false, active: true, created_at: new Date(), updated_at: new Date() },
              ],
              total: 1,
              page: 1,
              limit: 10000,
            },
      )

      const result = await service.cloneCatalog("user-1", "store-primary", "store-2", {
        from_store_id: "store-primary",
      })

      expect(categories.create).toHaveBeenCalledTimes(1)
      expect(categories.create).toHaveBeenCalledWith(
        { name: "Vitaminas", description: null },
        "store-2",
      )
      expect(medicines.create).toHaveBeenCalledTimes(1)
      expect(medicines.create).toHaveBeenCalledWith(
        expect.objectContaining({
          commercial_name: "Vitamina C",
          category_id: "cat-target-2",
          stock: 0,
        }),
        "store-2",
      )
      expect(result).toEqual({
        created: { categories: 1, medicines: 1 },
        skipped: { medicines: 2 },
      })
    })
  })

  describe("store sales history", () => {
    it("serves an archived store through the sales service using the store from the route", async () => {
      vi.mocked(repository.findStoreInfo).mockResolvedValue(
        makeStore({ id: "store-old", is_primary: false, name: "Sucursal Vieja", deleted_at: new Date() }),
      )

      await service.listStoreSales("user-1", "store-primary", "store-old", { page: 1, limit: 10 })

      expect(sales.list).toHaveBeenCalledWith({ page: 1, limit: 10, storeId: "store-old" })
    })

    it("rejects a store of another business", async () => {
      vi.mocked(repository.findStoreInfo).mockResolvedValue(makeStore({ business_id: "business-2" }))
      vi.mocked(repository.primaryStoreId).mockResolvedValue("store-other-primary")
      vi.mocked(repository.findMembership).mockResolvedValue(null)

      await expect(
        service.getStoreSale("user-1", "store-primary", "store-other", "sale-1"),
      ).rejects.toMatchObject({ code: "STORE_MANAGE_FORBIDDEN" })
      expect(sales.getById).not.toHaveBeenCalled()
    })
  })

  describe("consolidated", () => {
    it("returns flat per-store totals and their sums", async () => {
      vi.mocked(repository.storeTotals).mockResolvedValue([
        makeStoreTotals({ store_id: "store-primary", total_sales: 3, total_revenue: 30 }),
        makeStoreTotals({
          store_id: "store-2",
          store_name: "Sucursal Norte",
          is_primary: false,
          is_archived: true,
          total_sales: 2,
          total_revenue: 20,
        }),
      ])

      const result = await service.consolidated("user-1", "store-primary", {
        from: new Date("2026-01-01T00:00:00Z"),
        to: new Date("2026-01-31T23:59:59Z"),
      })

      expect(repository.storeTotals).toHaveBeenCalledWith("business-1", {
        from: new Date("2026-01-01T00:00:00Z"),
        to: new Date("2026-01-31T23:59:59Z"),
      })
      expect(result.stores).toHaveLength(2)
      expect(result.stores[1]).toMatchObject({ store_id: "store-2", is_archived: true })
      expect(result.totals).toEqual({ total_sales: 5, total_revenue: 50, total_expenses: 0 })
    })

    it("rejects a manager without the primary admin membership", async () => {
      vi.mocked(repository.findMembership).mockResolvedValue(makeMembership({ role: "farmaceutico" }))

      await expect(
        service.consolidated("user-1", "store-primary", {}),
      ).rejects.toMatchObject({ code: "STORE_MANAGE_FORBIDDEN" })
      expect(repository.storeTotals).not.toHaveBeenCalled()
    })
  })
})
