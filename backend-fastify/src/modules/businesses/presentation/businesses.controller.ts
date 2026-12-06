// HTTP handlers of `/business`: stores of the authenticated user, store lifecycle inside the business,
// catalog clone, branch sales history and the consolidated report.

import type { FastifyReply, FastifyRequest } from "fastify"
import { endOfDay } from "@/core/utils/date"
import { createSaleService } from "@/modules/sales/application/sales.service"
import { SaleRepository } from "@/modules/sales/infrastructure/sales.drizzle.repository"
import { SaleQuerySchema } from "@/modules/sales/presentation/sales.dto"
import { CategoryRepository } from "@/modules/categories/infrastructure/categories.drizzle.repository"
import { MedicineRepository } from "@/modules/medicines/infrastructure/medicines.drizzle.repository"
import { createBusinessService } from "../application/businesses.service"
import { BusinessRepository } from "../infrastructure/businesses.drizzle.repository"
import {
  CloneCatalogDtoSchema,
  ConsolidatedReportQuerySchema,
  CreateStoreDtoSchema,
  StoreListQuerySchema,
  StoreParamsSchema,
  StoreSaleParamsSchema,
  UpdateStoreDtoSchema,
} from "./businesses.dto"

const service = createBusinessService({
  repository: BusinessRepository,
  categories: CategoryRepository,
  medicines: MedicineRepository,
  sales: createSaleService(SaleRepository),
})

export const businessesController = {
  list: async (request: FastifyRequest, reply: FastifyReply) => {
    const query = StoreListQuerySchema.parse(request.query ?? {})

    return reply.send(
      await service.list(request.userId!, { includeArchived: query.include_archived === true }),
    )
  },

  create: async (request: FastifyRequest, reply: FastifyReply) => {
    const data = CreateStoreDtoSchema.parse(request.body)
    const store = await service.create(request.userId!, request.storeId, data)

    return reply.status(201).send(store)
  },

  update: async (request: FastifyRequest, reply: FastifyReply) => {
    const { storeId } = StoreParamsSchema.parse(request.params)
    const data = UpdateStoreDtoSchema.parse(request.body)

    return reply.send(await service.update(request.userId!, request.storeId, storeId, data))
  },

  archive: async (request: FastifyRequest, reply: FastifyReply) => {
    const { storeId } = StoreParamsSchema.parse(request.params)
    await service.archive(request.userId!, request.storeId, storeId)

    return reply.status(204).send()
  },

  cloneCatalog: async (request: FastifyRequest, reply: FastifyReply) => {
    const { storeId } = StoreParamsSchema.parse(request.params)
    const data = CloneCatalogDtoSchema.parse(request.body)

    return reply.send(await service.cloneCatalog(request.userId!, request.storeId, storeId, data))
  },

  storeSales: async (request: FastifyRequest, reply: FastifyReply) => {
    const { storeId } = StoreParamsSchema.parse(request.params)
    const query = SaleQuerySchema.parse(request.query ?? {})

    return reply.send(
      await service.listStoreSales(request.userId!, request.storeId, storeId, query),
    )
  },

  storeSale: async (request: FastifyRequest, reply: FastifyReply) => {
    const { storeId, saleId } = StoreSaleParamsSchema.parse(request.params)

    return reply.send(
      await service.getStoreSale(request.userId!, request.storeId, storeId, saleId),
    )
  },

  consolidated: async (request: FastifyRequest, reply: FastifyReply) => {
    const query = ConsolidatedReportQuerySchema.parse(request.query ?? {})

    return reply.send(
      await service.consolidated(request.userId!, request.storeId, {
        from: query.start_date ? new Date(query.start_date) : undefined,
        to: query.end_date ? endOfDay(query.end_date) : undefined,
      }),
    )
  },
}
