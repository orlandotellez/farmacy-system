import type { FastifyReply, FastifyRequest } from "fastify"
import { createSaleService } from "../application/sales.service"
import { SaleRepository } from "../infrastructure/sales.drizzle.repository"
import { CancelSaleDtoSchema, CreateSaleDtoSchema, ReportQuerySchema, RevenueTrendQuerySchema, SaleQuerySchema } from "./sales.dto"
import { sseEmit } from "@/config/sse"

const service = createSaleService(SaleRepository)

export const salesController = {
  create: async (request: FastifyRequest, reply: FastifyReply) => {
    const data = CreateSaleDtoSchema.parse(request.body)
    const sale = await service.create({ ...data, user_id: request.userId! }, request.storeId!)
    if (request.storeId) {
      sseEmit(request.storeId, "sale.created", {
        id: sale.id,
        total: sale.total,
        user_name: sale.user_name,
        created_at: sale.created_at,
        medicine_ids: [...new Set(sale.items.map((item) => item.medicine_id))],
      })
    }
    return reply.status(201).send(sale)
  },

  getById: async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    return reply.send(await service.getById(id, request.storeId!))
  },

  list: async (request: FastifyRequest, reply: FastifyReply) => {
    const query = SaleQuerySchema.parse(request.query)
    return reply.send(await service.list({ ...query, storeId: request.storeId! }))
  },

  cancel: async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const { reason } = CancelSaleDtoSchema.parse(request.body)
    const sale = await service.cancel(id, reason, request.userId!, request.storeId!)
    if (request.storeId) sseEmit(request.storeId, "sale.cancelled", { id })
    return reply.send(sale)
  },

  report: async (request: FastifyRequest, reply: FastifyReply) => {
    const query = ReportQuerySchema.parse(request.query)
    return reply.send(await service.getReport({ ...query, storeId: request.storeId! }))
  },

  revenueTrend: async (request: FastifyRequest, reply: FastifyReply) => {
    const query = RevenueTrendQuerySchema.parse(request.query)
    return reply.send(await service.getRevenueTrend({ ...query, store_id: request.storeId! }))
  },
}
