// Drizzle persistence of the businesses module: business lookup, user store access, memberships,
// store lifecycle inside a business, default categories seeding and consolidated branch totals.

import { randomUUID } from "node:crypto"
import { and, asc, desc, eq, isNull, ne, sql } from "drizzle-orm"
import { businesses, category, sale, store, userStores } from "@/db/schema"
import { db } from "@/index"
import { DEFAULT_CATEGORIES } from "../domain/businesses.categories"
import type {
  CreateMembershipData,
  CreateStoreData,
  IBusinessEntity,
  IStoreAccessEntity,
  IStoreEntity,
  IStoreTotalsEntity,
  IUserStoreEntity,
  UpdateStoreData,
} from "../domain/businesses.entities"
import type { IBusinessRepository } from "../domain/businesses.interface"

type Database = typeof db
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0]
export type DatabaseExecutor = Database | Transaction

type BusinessRow = typeof businesses.$inferSelect
type StoreRow = typeof store.$inferSelect
type UserStoreRow = typeof userStores.$inferSelect

const mapBusiness = (row: BusinessRow): IBusinessEntity => ({
  id: row.id,
  name: row.name,
  created_at: row.createdAt,
  updated_at: row.updatedAt,
})

const mapStore = (row: StoreRow): IStoreEntity => ({
  id: row.id,
  name: row.name,
  address: row.address ?? undefined,
  phone: row.phone ?? undefined,
  business_id: row.businessId,
  is_primary: row.isPrimary,
  deleted_at: row.deletedAt ?? undefined,
})

const mapMembership = (row: UserStoreRow): IUserStoreEntity => ({
  id: row.id,
  user_id: row.userId,
  store_id: row.storeId,
  role: row.role,
  is_default: row.isDefault,
  created_at: row.createdAt,
  updated_at: row.updatedAt,
})

const storeAccessSelection = {
  id: store.id,
  name: store.name,
  address: store.address,
  phone: store.phone,
  isPrimary: store.isPrimary,
  role: userStores.role,
  businessId: businesses.id,
  businessName: businesses.name,
  archivedAt: store.deletedAt,
}

type StoreAccessRow = {
  id: string
  name: string
  address: string | null
  phone: string | null
  isPrimary: boolean
  role: IStoreAccessEntity["role"]
  businessId: string
  businessName: string
  archivedAt: Date | null
}

const mapStoreAccess = (row: StoreAccessRow): IStoreAccessEntity => ({
  id: row.id,
  name: row.name,
  address: row.address ?? undefined,
  phone: row.phone ?? undefined,
  is_primary: row.isPrimary,
  role: row.role,
  business_id: row.businessId,
  business_name: row.businessName,
  is_archived: row.archivedAt !== null,
  archived_at: row.archivedAt ?? undefined,
})

type StoreTotalsRow = {
  store_id: string
  store_name: string
  is_primary: boolean
  is_archived: boolean
  total_sales: number | string
  total_revenue: string | number | null
  total_expenses: string | number | null
}

export const createBusinessRepository = (executor: DatabaseExecutor = db): IBusinessRepository => {
  const client = () => executor as Database

  return {
    async findById(businessId) {
      const [row] = await client().select().from(businesses).where(eq(businesses.id, businessId)).limit(1)

      return row ? mapBusiness(row) : null
    },

    async findByStoreId(storeId) {
      const [row] = await client()
        .select({ business: businesses })
        .from(store)
        .innerJoin(businesses, eq(businesses.id, store.businessId))
        .where(and(eq(store.id, storeId), isNull(store.deletedAt)))
        .limit(1)

      return row ? mapBusiness(row.business) : null
    },

    async findStoreInfo(storeId, options) {
      const conditions = [eq(store.id, storeId)]
      if (!options?.includeArchived) conditions.push(isNull(store.deletedAt))

      const [row] = await client().select().from(store).where(and(...conditions)).limit(1)

      return row ? mapStore(row) : null
    },

    async findStoreInBusiness(businessId, storeId, options) {
      const conditions = [eq(store.businessId, businessId), eq(store.id, storeId)]
      if (!options?.includeArchived) conditions.push(isNull(store.deletedAt))

      const [row] = await client().select().from(store).where(and(...conditions)).limit(1)

      return row ? mapStore(row) : null
    },

    async primaryStoreId(businessId) {
      const [row] = await client()
        .select({ id: store.id })
        .from(store)
        .where(
          and(
            eq(store.businessId, businessId),
            eq(store.isPrimary, true),
            isNull(store.deletedAt),
          ),
        )
        .limit(1)

      return row?.id ?? null
    },

    async findMembership(userId, storeId) {
      const [row] = await client()
        .select({ membership: userStores })
        .from(userStores)
        .innerJoin(store, eq(store.id, userStores.storeId))
        .where(
          and(
            eq(userStores.userId, userId),
            eq(userStores.storeId, storeId),
            isNull(store.deletedAt),
          ),
        )
        .limit(1)

      return row ? mapMembership(row.membership) : null
    },

    async findDefaultMembership(userId) {
      const [row] = await client()
        .select({ membership: userStores })
        .from(userStores)
        .innerJoin(store, eq(store.id, userStores.storeId))
        .where(
          and(
            eq(userStores.userId, userId),
            eq(userStores.isDefault, true),
            isNull(store.deletedAt),
          ),
        )
        .limit(1)

      return row ? mapMembership(row.membership) : null
    },

    async listStoreAccess(userId, options) {
      const conditions = [eq(userStores.userId, userId)]
      if (!options.includeArchived) conditions.push(isNull(store.deletedAt))

      const rows = await client()
        .select(storeAccessSelection)
        .from(userStores)
        .innerJoin(store, eq(store.id, userStores.storeId))
        .innerJoin(businesses, eq(businesses.id, store.businessId))
        .where(and(...conditions))
        .orderBy(asc(businesses.name), desc(store.isPrimary), asc(store.createdAt), asc(store.id))

      return rows.map(mapStoreAccess)
    },

    async findStoreAccess(userId, storeId) {
      const [row] = await client()
        .select(storeAccessSelection)
        .from(userStores)
        .innerJoin(store, eq(store.id, userStores.storeId))
        .innerJoin(businesses, eq(businesses.id, store.businessId))
        .where(
          and(
            eq(userStores.userId, userId),
            eq(store.id, storeId),
            isNull(store.deletedAt),
          ),
        )
        .limit(1)

      return row ? mapStoreAccess(row) : null
    },

    async storeNameTaken(businessId, name, exceptStoreId) {
      const conditions = [eq(store.businessId, businessId), eq(store.name, name)]
      if (exceptStoreId) conditions.push(ne(store.id, exceptStoreId))

      const [row] = await client()
        .select({ id: store.id })
        .from(store)
        .where(and(...conditions))
        .limit(1)

      return Boolean(row)
    },

    async createBusiness(name) {
      const [row] = await client()
        .insert(businesses)
        .values({ id: randomUUID(), name })
        .returning()

      return mapBusiness(row)
    },

    async createStore(data: CreateStoreData) {
      const [row] = await client()
        .insert(store)
        .values({
          id: randomUUID(),
          name: data.name,
          address: data.address ?? null,
          phone: data.phone ?? null,
          businessId: data.business_id,
          isPrimary: data.is_primary,
          createdAt: new Date(),
        })
        .returning()

      return mapStore(row)
    },

    async updateStore(businessId, storeId, data: UpdateStoreData) {
      const [row] = await client()
        .update(store)
        .set({
          ...(data.name !== undefined && { name: data.name }),
          ...(data.address !== undefined && { address: data.address }),
          ...(data.phone !== undefined && { phone: data.phone }),
        })
        .where(
          and(eq(store.businessId, businessId), eq(store.id, storeId), isNull(store.deletedAt)),
        )
        .returning()

      return row ? mapStore(row) : null
    },

    async archiveStore(businessId, storeId) {
      const rows = await client()
        .update(store)
        .set({ deletedAt: new Date() })
        .where(
          and(eq(store.businessId, businessId), eq(store.id, storeId), isNull(store.deletedAt)),
        )
        .returning({ id: store.id })

      return rows.length > 0
    },

    async createMembership(data: CreateMembershipData) {
      const [row] = await client()
        .insert(userStores)
        .values({
          id: randomUUID(),
          userId: data.user_id,
          storeId: data.store_id,
          role: data.role,
          isDefault: data.is_default,
        })
        .returning()

      return mapMembership(row)
    },

    async seedDefaultCategories(storeId) {
      const rows = await client()
        .insert(category)
        .values(
          DEFAULT_CATEGORIES.map((defaultCategory) => ({
            id: randomUUID(),
            name: defaultCategory.name,
            description: defaultCategory.description,
            storeId,
          })),
        )
        .onConflictDoNothing()
        .returning({ id: category.id })

      return rows.length
    },

    async storeTotals(businessId, range) {
      const from = range.from ?? null
      const to = range.to ?? null
      const result = await client().execute(sql`
        SELECT st."id" AS store_id,
               st."name" AS store_name,
               st."is_primary" AS is_primary,
               (st."deleted_at" IS NOT NULL) AS is_archived,
               COALESCE(sales.total_sales, 0)::int AS total_sales,
               COALESCE(sales.total_revenue, 0) AS total_revenue,
               0::numeric AS total_expenses
        FROM "store" st
        LEFT JOIN (
            SELECT s."store_id",
                   COUNT(*)::int AS total_sales,
                   SUM(s."total") AS total_revenue
            FROM "sale" s
            WHERE s."status" = 'completada'
              AND (${from}::timestamptz IS NULL OR s."created_at" >= ${from})
              AND (${to}::timestamptz IS NULL OR s."created_at" <= ${to})
            GROUP BY s."store_id"
        ) sales ON sales."store_id" = st."id"
        WHERE st."business_id" = ${businessId}
        ORDER BY st."is_primary" DESC, st."created_at" ASC, st."id" ASC
      `)
      const rows = result.rows as unknown as StoreTotalsRow[]

      return rows.map<IStoreTotalsEntity>((row) => ({
        store_id: row.store_id,
        store_name: row.store_name,
        is_primary: row.is_primary,
        is_archived: row.is_archived,
        total_sales: Number(row.total_sales),
        total_revenue: Number(row.total_revenue ?? 0),
        total_expenses: Number(row.total_expenses ?? 0),
      }))
    },
  }
}

export const BusinessRepository = createBusinessRepository()
