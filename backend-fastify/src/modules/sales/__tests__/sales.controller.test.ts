// Controller test: sale mutations emit one SSE event, with a de-duplicated medicine id list on create.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const MEDICINE_A = "11111111-1111-1111-1111-111111111111"
const MEDICINE_B = "22222222-2222-2222-2222-222222222222"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  cancel: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/sales.service", () => ({ createSaleService: () => service }))
vi.mock("../infrastructure/sales.drizzle.repository", () => ({ SaleRepository: {} }))

import { salesController } from "../presentation/sales.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

const createBody = {
  items: [
    { medicine_id: MEDICINE_A, quantity: 1 },
    { medicine_id: MEDICINE_B, quantity: 1 },
    { medicine_id: MEDICINE_A, quantity: 2 },
  ],
  payment_method: "tarjeta_debito",
}

const saleResponse = {
  id: "sale-1",
  total: 18.5,
  user_name: "Ana Pérez",
  created_at: "2026-01-15T10:00:00.000Z",
  items: [
    { medicine_id: MEDICINE_A },
    { medicine_id: MEDICINE_B },
    { medicine_id: MEDICINE_A },
  ],
}

describe("sales controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits sale.created once with the response fields and de-duplicated medicine ids", async () => {
    service.create.mockResolvedValue(saleResponse)
    const { reply, send, status } = makeReply()

    await salesController.create({ storeId: "store-1", userId: "user-1", body: createBody } as unknown as FastifyRequest, reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "sale.created", {
      id: "sale-1",
      total: 18.5,
      user_name: "Ana Pérez",
      created_at: "2026-01-15T10:00:00.000Z",
      medicine_ids: [MEDICINE_A, MEDICINE_B],
    })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith(saleResponse)

    await salesController.create({ userId: "user-1", body: createBody } as unknown as FastifyRequest, makeReply().reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits sale.cancelled once after a successful cancel", async () => {
    service.cancel.mockResolvedValue({ id: "sale-1", status: "anulada" })
    const { reply } = makeReply()

    await salesController.cancel(
      { storeId: "store-1", userId: "user-1", params: { id: "sale-1" }, body: { reason: "Duplicada" } } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "sale.cancelled", { id: "sale-1" })
  })

  it("emits nothing when the service rejects", async () => {
    service.create.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      salesController.create({ storeId: "store-1", userId: "user-1", body: createBody } as unknown as FastifyRequest, reply),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
