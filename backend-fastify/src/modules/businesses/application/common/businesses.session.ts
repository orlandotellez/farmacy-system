// Session store resolution by membership: the user's default membership, then the membership of the
// store on the user row, then the primary store of that store's business, and finally the user row.

import type { Role } from "@/modules/auth/domain/auth.types"
import type { ISessionScopeEntity } from "../../domain/businesses.entities"
import type { IBusinessRepository } from "../../domain/businesses.interface"

export interface ISessionUser {
  id: string
  store_id: string
  role: Role
}

const scopeFromAccess = async (
  repository: IBusinessRepository,
  userId: string,
  preferredStoreId?: string | null,
): Promise<ISessionScopeEntity | null> => {
  if (!preferredStoreId) return null

  const access = await repository.findStoreAccess(userId, preferredStoreId)
  if (!access) return null

  return {
    store: {
      id: access.id,
      name: access.name,
      address: access.address,
      phone: access.phone,
      business_id: access.business_id,
      is_primary: access.is_primary,
    },
    role: access.role,
  }
}

const scopeFromMembership = async (
  repository: IBusinessRepository,
  storeId: string,
  role: Role,
): Promise<ISessionScopeEntity | null> => {
  const store = await repository.findStoreInfo(storeId)
  if (!store) return null

  return { store, role }
}

export const resolveSessionScope = async (
  repository: IBusinessRepository,
  user: ISessionUser,
  preferredStoreId?: string | null,
): Promise<ISessionScopeEntity | null> => {
  const preferred = await scopeFromAccess(repository, user.id, preferredStoreId)
  if (preferred) return preferred

  const defaultMembership = await repository.findDefaultMembership(user.id)
  if (defaultMembership) {
    const scope = await scopeFromMembership(repository, defaultMembership.store_id, defaultMembership.role)
    if (scope) return scope
  }

  const ownMembership = await repository.findMembership(user.id, user.store_id)
  if (ownMembership) {
    const scope = await scopeFromMembership(repository, ownMembership.store_id, ownMembership.role)
    if (scope) return scope
  }

  const ownStore = await repository.findStoreInfo(user.store_id)
  if (!ownStore) return null

  const primaryStoreId = await repository.primaryStoreId(ownStore.business_id)
  if (primaryStoreId) {
    const primaryMembership = await repository.findMembership(user.id, primaryStoreId)
    const primaryStore = await repository.findStoreInfo(primaryStoreId)
    if (primaryStore) return { store: primaryStore, role: primaryMembership?.role ?? user.role }
  }

  return { store: ownStore, role: user.role }
}
