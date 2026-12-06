// Persistence port of the businesses module: business lookup, store access of a user, memberships,
// store lifecycle inside a business and the consolidated per-store totals.

import type {
  CreateMembershipData,
  CreateStoreData,
  IBusinessEntity,
  IStoreAccessEntity,
  IStoreEntity,
  IStoreTotalsEntity,
  IUserStoreEntity,
  UpdateStoreData,
} from "./businesses.entities"

export interface IBusinessRepository {
  findById(businessId: string): Promise<IBusinessEntity | null>
  findByStoreId(storeId: string): Promise<IBusinessEntity | null>
  findStoreInfo(storeId: string, options?: { includeArchived?: boolean }): Promise<IStoreEntity | null>
  findStoreInBusiness(
    businessId: string,
    storeId: string,
    options?: { includeArchived?: boolean },
  ): Promise<IStoreEntity | null>
  primaryStoreId(businessId: string): Promise<string | null>
  findMembership(userId: string, storeId: string): Promise<IUserStoreEntity | null>
  findDefaultMembership(userId: string): Promise<IUserStoreEntity | null>
  listStoreAccess(userId: string, options: { includeArchived: boolean }): Promise<IStoreAccessEntity[]>
  findStoreAccess(userId: string, storeId: string): Promise<IStoreAccessEntity | null>
  storeNameTaken(businessId: string, name: string, exceptStoreId?: string): Promise<boolean>
  createBusiness(name: string): Promise<IBusinessEntity>
  createStore(data: CreateStoreData): Promise<IStoreEntity>
  updateStore(businessId: string, storeId: string, data: UpdateStoreData): Promise<IStoreEntity | null>
  archiveStore(businessId: string, storeId: string): Promise<boolean>
  createMembership(data: CreateMembershipData): Promise<IUserStoreEntity>
  seedDefaultCategories(storeId: string): Promise<number>
  storeTotals(businessId: string, range: { from?: Date; to?: Date }): Promise<IStoreTotalsEntity[]>
}
