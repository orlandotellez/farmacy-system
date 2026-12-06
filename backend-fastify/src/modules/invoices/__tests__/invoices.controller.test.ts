// Controller test: invoice mutations emit one SSE event and stay silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const SALE_ID = "11111111-1111-1111-1111-111111111111"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  cancel: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/invoices.service", () => ({ createInvoiceService: () => service }))
vi.mock("../infrastructure/invoices.drizzle.repository", () => ({ InvoiceRepository: {} }))

import { invoicesController } from "../presentation/invoices.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

const createBody = { sale_id: SALE_ID, invoice_type: "simplificada" }

describe("invoices controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits invoice.created once after a successful create and never without a store", async () => {
    service.create.mockResolvedValue({ id: "invoice-1" })
    const { reply, send, status } = makeReply()

    await invoicesController.create({ storeId: "store-1", userId: "user-1", body: createBody } as unknown as FastifyRequest, reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "invoice.created", { id: "invoice-1" })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "invoice-1" })

    await invoicesController.create({ userId: "user-1", body: createBody } as unknown as FastifyRequest, makeReply().reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits invoice.cancelled once after a successful cancel", async () => {
    service.cancel.mockResolvedValue({ id: "invoice-1", status: "anulada" })
    const { reply } = makeReply()

    await invoicesController.cancel(
      { storeId: "store-1", userId: "user-1", params: { id: "invoice-1" }, body: { reason: "Error de emisión" } } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "invoice.cancelled", { id: "invoice-1" })
  })

  it("emits nothing when the service rejects", async () => {
    service.cancel.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      invoicesController.cancel(
        { storeId: "store-1", userId: "user-1", params: { id: "invoice-1" }, body: { reason: "Error de emisión" } } as unknown as FastifyRequest,
        reply,
      ),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
