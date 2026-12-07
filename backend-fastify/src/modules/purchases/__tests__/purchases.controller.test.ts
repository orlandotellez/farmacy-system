// Controller test: purchase mutations emit one SSE event and stay silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const MEDICINE_ID = "11111111-1111-1111-1111-111111111111"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  approve: vi.fn(),
  receive: vi.fn(),
  cancel: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/purchases.service", () => ({ createPurchaseService: () => service }))
vi.mock("../infrastructure/purchases.drizzle.repository", () => ({ PurchaseRepository: {} }))

import { purchasesController } from "../presentation/purchases.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

const createBody = { items: [{ medicine_id: MEDICINE_ID, quantity: 10, unit_cost: 1.5 }] }

describe("purchases controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits purchase.created once after a successful create and never without a store", async () => {
    service.create.mockResolvedValue({ id: "purchase-1" })
    const { reply, send, status } = makeReply()

    await purchasesController.create(
      { storeId: "store-1", userId: "user-1", body: createBody } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "purchase.created", { id: "purchase-1" })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "purchase-1" })

    await purchasesController.create({ userId: "user-1", body: createBody } as unknown as FastifyRequest, makeReply().reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits purchase.approved once after a successful approve", async () => {
    service.approve.mockResolvedValue({ id: "purchase-1", status: "aprobada" })
    const { reply } = makeReply()

    await purchasesController.approve(
      { storeId: "store-1", userId: "user-1", params: { id: "purchase-1" } } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "purchase.approved", { id: "purchase-1" })
  })

  it("emits nothing when the service rejects", async () => {
    service.approve.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      purchasesController.approve(
        { storeId: "store-1", userId: "user-1", params: { id: "purchase-1" } } as unknown as FastifyRequest,
        reply,
      ),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
