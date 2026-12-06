// Controller test: medicine mutations emit one SSE event and stay silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/medicines.service", () => ({ createMedicineService: () => service }))
vi.mock("../infrastructure/medicines.drizzle.repository", () => ({ MedicineRepository: {} }))

import { medicinesController } from "../presentation/medicines.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

const createBody = { commercial_name: "Ibuprofeno 400mg", sale_price: 2.5 }

describe("medicines controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits medicine.created once after a successful create and never without a store", async () => {
    service.create.mockResolvedValue({ id: "medicine-1" })
    const { reply, send, status } = makeReply()

    await medicinesController.create({ storeId: "store-1", body: createBody } as unknown as FastifyRequest, reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "medicine.created", { id: "medicine-1" })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "medicine-1" })

    await medicinesController.create({ body: createBody } as unknown as FastifyRequest, makeReply().reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits medicine.updated once after a successful update", async () => {
    service.update.mockResolvedValue({ id: "medicine-1" })
    const { reply, status } = makeReply()

    await medicinesController.update(
      { storeId: "store-1", params: { id: "medicine-1" }, body: { sale_price: 3 } } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "medicine.updated", { id: "medicine-1" })
    expect(status).toHaveBeenCalledWith(200)
  })

  it("emits medicine.deleted once after a successful delete", async () => {
    service.delete.mockResolvedValue(undefined)
    const { reply } = makeReply()

    await medicinesController.delete({ storeId: "store-1", params: { id: "medicine-1" } } as unknown as FastifyRequest, reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "medicine.deleted", { id: "medicine-1" })
  })

  it("emits nothing when the service rejects", async () => {
    service.create.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      medicinesController.create({ storeId: "store-1", body: createBody } as unknown as FastifyRequest, reply),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
