// Controller test: supplier mutations emit one SSE event and stay silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/suppliers.service", () => ({ createSupplierService: () => service }))
vi.mock("../infrastructure/suppliers.drizzle.repository", () => ({ SupplierRepository: {} }))

import { suppliersController } from "../presentation/suppliers.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

describe("suppliers controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits supplier.created once after a successful create and never without a store", async () => {
    service.create.mockResolvedValue({ id: "supplier-1" })
    const { reply, send, status } = makeReply()

    await suppliersController.create({ storeId: "store-1", body: { name: "Distribuidora Andina" } } as unknown as FastifyRequest, reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "supplier.created", { id: "supplier-1" })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "supplier-1" })

    await suppliersController.create({ body: { name: "Distribuidora Andina" } } as unknown as FastifyRequest, makeReply().reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits supplier.updated once after a successful update", async () => {
    service.update.mockResolvedValue({ id: "supplier-1" })
    const { reply } = makeReply()

    await suppliersController.update(
      { storeId: "store-1", params: { id: "supplier-1" }, body: { phone: "0999999999" } } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "supplier.updated", { id: "supplier-1" })
  })

  it("emits nothing when the service rejects", async () => {
    service.update.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      suppliersController.update(
        { storeId: "store-1", params: { id: "supplier-1" }, body: { phone: "0999999999" } } as unknown as FastifyRequest,
        reply,
      ),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
