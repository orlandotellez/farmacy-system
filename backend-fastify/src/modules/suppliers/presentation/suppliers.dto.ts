import { z } from "zod"
import { optionalQueryBoolean } from "@/core/validation/query-boolean"

export const CreateSupplierDtoSchema = z.object({
  name: z.string().min(1, "Name is required"),
  company: z.string().optional(),
  ruc: z.string().optional(),
  contact_name: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
  is_active: z.boolean().optional(),
})

export const UpdateSupplierDtoSchema = z.object({
  name: z.string().min(1).optional(),
  company: z.string().optional().nullable(),
  ruc: z.string().optional().nullable(),
  contact_name: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  is_active: z.boolean().optional(),
})

export const SupplierQuerySchema = z.object({
  search: z.string().optional(),
  is_active: optionalQueryBoolean,
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
})

export type CreateSupplierDto = z.infer<typeof CreateSupplierDtoSchema>
export type UpdateSupplierDto = z.infer<typeof UpdateSupplierDtoSchema>
export type SupplierQueryDto = z.infer<typeof SupplierQuerySchema>
