// Authorization of the businesses actions: only the admin of the primary store of the business manages
// its stores, and the branch history resolves a target store that may be archived.

import type { IBusinessEntity, IStoreEntity } from "../../domain/businesses.entities"
import type { IBusinessRepository } from "../../domain/businesses.interface"
import { StoreManageForbiddenError } from "../../domain/businesses.errors"

async function requirePrimaryAdminMembership(
  repository: IBusinessRepository,
  userId: string,
  businessId: string,
): Promise<void> {
  const primaryStoreId = await repository.primaryStoreId(businessId)
  if (!primaryStoreId) throw new StoreManageForbiddenError()

  const membership = await repository.findMembership(userId, primaryStoreId)
  if (!membership || membership.role !== "admin") throw new StoreManageForbiddenError()
}

export async function requireManagingBusiness(
  repository: IBusinessRepository,
  userId: string,
  activeStoreId?: string | null,
): Promise<IBusinessEntity> {
  if (!activeStoreId) throw new StoreManageForbiddenError()

  const business = await repository.findByStoreId(activeStoreId)
  if (!business) throw new StoreManageForbiddenError()

  await requirePrimaryAdminMembership(repository, userId, business.id)

  return business
}

export async function requireStoreInBusiness(
  repository: IBusinessRepository,
  businessId: string,
  storeId: string,
  options?: { includeArchived?: boolean },
): Promise<IStoreEntity> {
  const store = await repository.findStoreInBusiness(businessId, storeId, options)
  if (!store) throw new StoreManageForbiddenError()

  return store
}

export async function requireManagedStoreIncludingArchived(
  repository: IBusinessRepository,
  userId: string,
  storeId: string,
): Promise<IStoreEntity> {
  const store = await repository.findStoreInfo(storeId, { includeArchived: true })
  if (!store) throw new StoreManageForbiddenError()

  await requirePrimaryAdminMembership(repository, userId, store.business_id)

  return store
}
