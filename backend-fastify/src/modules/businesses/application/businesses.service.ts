// Business service: store listing, creation, partial edit, archive, catalog clone between branches,
// read-only branch sales history and the consolidated report of the business.

import { BadRequestError } from "@/core/errors/AppError"
import type { ICategoryRepository } from "@/modules/categories/domain/categories.interface"
import type { IMedicineRepository } from "@/modules/medicines/domain/medicines.interface"
import type {
  ICreateStorePayload,
  IUpdateStorePayload,
  ICloneCatalogPayload,
} from "../domain/businesses.types"
import type { IBusinessRepository } from "../domain/businesses.interface"
import type {
  ICloneCatalogResponse,
  IConsolidatedReportResponse,
  IManagedStoreResponse,
  ISaleHistoryPort,
  IStoreAccessResponse,
  StoreSalesParams,
} from "../domain/businesses.types"
import type { ICatalogCloneOutcome } from "../domain/businesses.entities"
import {
  StoreManageForbiddenError,
  StorePrimaryArchiveForbiddenError,
  StoreNameTakenError,
} from "../domain/businesses.errors"
import {
  requireManagedStoreIncludingArchived,
  requireManagingBusiness,
  requireStoreInBusiness,
} from "./common/businesses.access"
import {
  mapCloneOutcomeToResponse,
  mapManagedStoreToResponse,
  mapStoreAccessToResponse,
  mapStoreTotalsToResponse,
  sumStoreTotals,
} from "./common/businesses.mappers"

const CATALOG_CLONE_LIMIT = 10000
const STORE_NAME_FIELD = "name"

export interface IBusinessServiceDeps {
  repository: IBusinessRepository
  categories: ICategoryRepository
  medicines: IMedicineRepository
  sales: ISaleHistoryPort
}

const requireName = (raw: string): string => {
  const name = raw.trim()
  if (!name) throw new BadRequestError(`${STORE_NAME_FIELD} is required`)

  return name
}

const emptyToNull = (value?: string | null): string | null | undefined => {
  if (value === undefined) return undefined
  if (value === null) return null

  const trimmed = value.trim()

  return trimmed === "" ? null : trimmed
}

const addToCatalog = async (
  deps: IBusinessServiceDeps,
  userId: string,
  activeStoreId: string | null | undefined,
  storeId: string,
  fromStoreId: string,
): Promise<ICatalogCloneOutcome> => {
  const business = await requireManagingBusiness(deps.repository, userId, activeStoreId)
  await requireStoreInBusiness(deps.repository, business.id, storeId)
  const source = await requireStoreInBusiness(deps.repository, business.id, fromStoreId)

  const sourceCategories = (
    await deps.categories.findAll({ storeId: source.id, limit: CATALOG_CLONE_LIMIT })
  ).categories
  const destinationCategories = (
    await deps.categories.findAll({ storeId, limit: CATALOG_CLONE_LIMIT })
  ).categories
  const categoryIdByName = new Map(destinationCategories.map((category) => [category.name, category.id]))
  const categoryIdMap = new Map<string, string>()
  let createdCategories = 0

  for (const category of sourceCategories) {
    const existing = categoryIdByName.get(category.name)
    if (existing) {
      categoryIdMap.set(category.id, existing)
      continue
    }

    const created = await deps.categories.create(
      { name: category.name, description: category.description ?? null },
      storeId,
    )
    categoryIdByName.set(created.name, created.id)
    categoryIdMap.set(category.id, created.id)
    createdCategories += 1
  }

  const sourceMedicines = (
    await deps.medicines.findAll({ storeId: source.id, limit: CATALOG_CLONE_LIMIT })
  ).medicines
  const destinationMedicines = (
    await deps.medicines.findAll({ storeId, limit: CATALOG_CLONE_LIMIT })
  ).medicines
  const barcodes = new Set(
    destinationMedicines.map((medicine) => medicine.barcode).filter((barcode) => Boolean(barcode)),
  )
  const names = new Set(destinationMedicines.map((medicine) => medicine.commercial_name))
  let createdMedicines = 0
  let skippedMedicines = 0

  for (const medicine of sourceMedicines) {
    const duplicated = medicine.barcode ? barcodes.has(medicine.barcode) : names.has(medicine.commercial_name)
    if (duplicated) {
      skippedMedicines += 1
      continue
    }

    await deps.medicines.create(
      {
        barcode: medicine.barcode ?? undefined,
        internal_code: medicine.internal_code ?? undefined,
        commercial_name: medicine.commercial_name,
        generic_name: medicine.generic_name ?? undefined,
        active_ingredient: medicine.active_ingredient ?? undefined,
        concentration: medicine.concentration ?? undefined,
        presentation: medicine.presentation ?? undefined,
        pharmaceutical_form: medicine.pharmaceutical_form ?? undefined,
        laboratory: medicine.laboratory ?? undefined,
        category_id: medicine.category_id ? categoryIdMap.get(medicine.category_id) : undefined,
        supplier_id: medicine.supplier_id ?? undefined,
        unit_type: medicine.unit_type ?? undefined,
        unit_quantity: medicine.unit_quantity ?? undefined,
        purchase_price: medicine.purchase_price,
        sale_price: medicine.sale_price,
        stock: 0,
        low_stock_threshold: medicine.low_stock_threshold,
        requires_prescription: medicine.requires_prescription,
        is_controlled: medicine.is_controlled,
        image: medicine.image ?? undefined,
        active: medicine.active,
      },
      storeId,
    )

    if (medicine.barcode) barcodes.add(medicine.barcode)
    else names.add(medicine.commercial_name)
    createdMedicines += 1
  }

  return {
    created_categories: createdCategories,
    created_medicines: createdMedicines,
    skipped_medicines: skippedMedicines,
  }
}

export const createBusinessService = (deps: IBusinessServiceDeps) => ({
  list: async (
    userId: string,
    options: { includeArchived: boolean },
  ): Promise<IStoreAccessResponse[]> => {
    const stores = await deps.repository.listStoreAccess(userId, {
      includeArchived: options.includeArchived,
    })

    return stores.map(mapStoreAccessToResponse)
  },

  create: async (
    userId: string,
    activeStoreId: string | null | undefined,
    data: ICreateStorePayload,
  ): Promise<IManagedStoreResponse> => {
    const name = requireName(data.name)
    const business = await requireManagingBusiness(deps.repository, userId, activeStoreId)

    if (await deps.repository.storeNameTaken(business.id, name)) throw new StoreNameTakenError()

    const store = await deps.repository.createStore({
      business_id: business.id,
      name,
      address: emptyToNull(data.address) ?? null,
      phone: emptyToNull(data.phone) ?? null,
      is_primary: false,
    })

    await deps.repository.seedDefaultCategories(store.id)
    await deps.repository.createMembership({
      user_id: userId,
      store_id: store.id,
      role: "admin",
      is_default: false,
    })

    return mapManagedStoreToResponse({ store, business })
  },

  update: async (
    userId: string,
    activeStoreId: string | null | undefined,
    storeId: string,
    data: IUpdateStorePayload,
  ): Promise<IManagedStoreResponse> => {
    const name = data.name === undefined ? undefined : requireName(data.name)
    const business = await requireManagingBusiness(deps.repository, userId, activeStoreId)
    const address = emptyToNull(data.address)
    const phone = emptyToNull(data.phone)

    if (name && (await deps.repository.storeNameTaken(business.id, name, storeId))) {
      throw new StoreNameTakenError()
    }

    const hasChanges = name !== undefined || address !== undefined || phone !== undefined
    const store = hasChanges
      ? await deps.repository.updateStore(business.id, storeId, { name, address, phone })
      : await deps.repository.findStoreInBusiness(business.id, storeId)
    if (!store) throw new StoreManageForbiddenError()

    return mapManagedStoreToResponse({ store, business })
  },

  archive: async (
    userId: string,
    activeStoreId: string | null | undefined,
    storeId: string,
  ): Promise<void> => {
    const business = await requireManagingBusiness(deps.repository, userId, activeStoreId)
    const store = await requireStoreInBusiness(deps.repository, business.id, storeId)

    if (store.is_primary) throw new StorePrimaryArchiveForbiddenError()

    await deps.repository.archiveStore(business.id, store.id)
  },

  cloneCatalog: async (
    userId: string,
    activeStoreId: string | null | undefined,
    storeId: string,
    data: ICloneCatalogPayload,
  ): Promise<ICloneCatalogResponse> => {
    const outcome = await addToCatalog(
      deps,
      userId,
      activeStoreId,
      storeId,
      data.from_store_id,
    )

    return mapCloneOutcomeToResponse(outcome)
  },

  listStoreSales: async (
    userId: string,
    _activeStoreId: string | null | undefined,
    storeId: string,
    params: StoreSalesParams,
  ) => {
    await requireManagedStoreIncludingArchived(deps.repository, userId, storeId)

    return deps.sales.list({ ...params, storeId })
  },

  getStoreSale: async (
    userId: string,
    _activeStoreId: string | null | undefined,
    storeId: string,
    saleId: string,
  ) => {
    await requireManagedStoreIncludingArchived(deps.repository, userId, storeId)

    return deps.sales.getById(saleId, storeId)
  },

  consolidated: async (
    userId: string,
    activeStoreId: string | null | undefined,
    range: { from?: Date; to?: Date },
  ): Promise<IConsolidatedReportResponse> => {
    const business = await requireManagingBusiness(deps.repository, userId, activeStoreId)
    const stores = await deps.repository.storeTotals(business.id, range)

    return {
      stores: stores.map(mapStoreTotalsToResponse),
      totals: sumStoreTotals(stores),
    }
  },
})
