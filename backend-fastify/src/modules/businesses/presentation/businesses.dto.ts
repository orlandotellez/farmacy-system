// DTO schemas of the `/business` routes: store payloads, archived filter, clone source, branch history
// and the consolidated report date range.

import { z } from "zod"
import { optionalQueryBoolean } from "@/core/validation/query-boolean"

const validDate = z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date")

export const CreateStoreDtoSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  address: z.string().trim().optional(),
  phone: z.string().trim().optional(),
})

export const UpdateStoreDtoSchema = z.object({
  name: z.string().trim().min(1, "Name is required").optional(),
  address: z.string().trim().optional().nullable(),
  phone: z.string().trim().optional().nullable(),
})

export const CloneCatalogDtoSchema = z.object({
  from_store_id: z.string().uuid("Invalid store ID"),
})

export const StoreListQuerySchema = z.object({
  include_archived: optionalQueryBoolean,
})

export const ConsolidatedReportQuerySchema = z.object({
  start_date: validDate.optional(),
  end_date: validDate.optional(),
})

export const StoreParamsSchema = z.object({
  storeId: z.string().uuid("Invalid store ID"),
})

export const StoreSaleParamsSchema = z.object({
  storeId: z.string().uuid("Invalid store ID"),
  saleId: z.string().uuid("Invalid sale ID"),
})

export type CreateStoreDto = z.infer<typeof CreateStoreDtoSchema>
export type UpdateStoreDto = z.infer<typeof UpdateStoreDtoSchema>
export type CloneCatalogDto = z.infer<typeof CloneCatalogDtoSchema>
