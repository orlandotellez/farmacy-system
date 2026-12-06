import type { FastifyReply, FastifyRequest } from "fastify"
import { createPrescriptionService } from "../application/prescriptions.service"
import { PrescriptionRepository } from "../infrastructure/prescriptions.drizzle.repository"
import {
  CreatePrescriptionDtoSchema,
  PrescriptionQuerySchema,
  UpdatePrescriptionDtoSchema,
  ValidatePrescriptionDtoSchema,
} from "./prescriptions.dto"
import { sseEmit } from "@/config/sse"

const service = createPrescriptionService(PrescriptionRepository)

export const prescriptionsController = {
  list: async (request: FastifyRequest, reply: FastifyReply) =>
    reply.send(await service.list({ ...PrescriptionQuerySchema.parse(request.query), storeId: request.storeId })),

  getById: async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    return reply.send(await service.getById(id, request.storeId!))
  },

  create: async (request: FastifyRequest, reply: FastifyReply) => {
    const prescription = await service.create(CreatePrescriptionDtoSchema.parse(request.body), request.storeId!)
    if (request.storeId) sseEmit(request.storeId, "prescription.created", { id: prescription.id })
    return reply.status(201).send(prescription)
  },

  update: async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const prescription = await service.update(id, UpdatePrescriptionDtoSchema.parse(request.body), request.storeId!)
    if (request.storeId) sseEmit(request.storeId, "prescription.updated", { id })
    return reply.send(prescription)
  },

  validate: async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const data = ValidatePrescriptionDtoSchema.parse(request.body)
    const prescription = await service.validate(id, request.storeId!, request.userId!, data)
    if (request.storeId) sseEmit(request.storeId, "prescription.validated", { id })
    return reply.send(prescription)
  },

  delete: async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    await service.delete(id, request.storeId!)
    if (request.storeId) sseEmit(request.storeId, "prescription.deleted", { id })
    return reply.send({ message: "Prescription deleted successfully" })
  },
}
