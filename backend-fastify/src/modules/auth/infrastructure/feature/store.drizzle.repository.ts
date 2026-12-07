// Drizzle persistence of the store of a session: lookup by id or name and the registration of a new
// business with its primary store, admin user, credentials account, default membership and categories.

import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { account, store, users } from "@/db/schema";
import { db } from "@/index";
import { IStoreRepository } from "../../domain/auth.interface";
import { IStoreResponse } from "../../domain/auth.types";
import { RegisterBusinessStoreData } from "../../domain/auth.entities";
import { NotFoundError } from "@/core/errors/AppError";
import { mapStoreToResponse } from "../../application/common/auth.mappers";
import { mapDrizzleUserToEntity } from "../mappers/auth.drizzle.mappers";
import { createBusinessRepository } from "@/modules/businesses/infrastructure/businesses.drizzle.repository";

export const StoreRepository: IStoreRepository = {
  async getStoreInfo(storeId: string): Promise<IStoreResponse> {
    const result = await StoreRepository.findStoreInfo(storeId);

    if (!result) throw new NotFoundError("Store not found");

    return result;
  },

  async findStoreInfo(storeId: string): Promise<IStoreResponse | null> {
    const [result] = await db
      .select()
      .from(store)
      .where(and(eq(store.id, storeId), isNull(store.deletedAt)))
      .limit(1);

    if (!result) return null;

    return mapStoreToResponse(result);
  },

  async findByName(name: string): Promise<IStoreResponse | null> {
    const [result] = await db
      .select()
      .from(store)
      .where(eq(store.name, name))
      .limit(1);

    if (!result) return null;

    return mapStoreToResponse(result);
  },

  async registerWithAdmin(
    data: RegisterBusinessStoreData,
  ): Promise<{ store: IStoreResponse; user: ReturnType<typeof mapDrizzleUserToEntity> }> {
    return db.transaction(async (tx) => {
      const businesses = createBusinessRepository(tx);
      const business = await businesses.createBusiness(data.store_name);
      const created = await businesses.createStore({
        business_id: business.id,
        name: data.store_name,
        address: data.store_address ?? null,
        phone: data.store_phone ?? null,
        is_primary: true,
      });

      const [userRow] = await tx
        .insert(users)
        .values({
          id: randomUUID(),
          name: data.admin_name,
          email: data.admin_email,
          role: "admin",
          emailVerified: data.admin_email_verified,
          storeId: created.id,
        })
        .returning();

      await tx.insert(account).values({
        id: randomUUID(),
        accountId: userRow.id,
        providerId: "credentials",
        userId: userRow.id,
        password: data.admin_password_hash,
      });

      await businesses.createMembership({
        user_id: userRow.id,
        store_id: created.id,
        role: "admin",
        is_default: true,
      });

      await businesses.seedDefaultCategories(created.id);

      return { store: mapStoreToResponse(created), user: mapDrizzleUserToEntity(userRow) };
    });
  },
};
