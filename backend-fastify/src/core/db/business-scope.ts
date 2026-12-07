// Alcance por negocio: resuelve qué filas puede ver una sucursal cuando el dato es compartido.

import { sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

export function businessOfStore(storeId: string | null) {
  return sql`(select business_id from store where id = ${storeId})`;
}

export function businessScope(
  table: { storeId: AnyPgColumn; businessId: AnyPgColumn },
  storeId: string
) {
  const business = businessOfStore(storeId);
  return sql`((${business} is null and ${table.storeId} = ${storeId}) or (${business} is not null and (${table.businessId} = ${business} or (${table.businessId} is null and ${table.storeId} in (select id from store where business_id = ${business})))))`;
}

export function businessStoreScope(storeColumn: AnyPgColumn, storeId: string) {
  const business = businessOfStore(storeId);
  return sql`((${business} is null and ${storeColumn} = ${storeId}) or (${storeColumn} in (select id from store where business_id = ${business})))`;
}
