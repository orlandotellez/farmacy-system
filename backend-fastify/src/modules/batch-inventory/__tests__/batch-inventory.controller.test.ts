// Controller test: batch mutations emit one SSE event and stay silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const MEDICINE_ID = "11111111-1111-1111-1111-111111111111"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/batch-inventory.service", () => ({ createBatchInventoryService: () => service }))
vi.mock("../infrastructure/batch-inventory.drizzle.repository", () => ({ BatchInventoryRepository: {} }))

import { batchInventoryController } from "../presentation/batch-inventory.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

const createBody = {
  batch_number: "L-001",
  medicine_id: MEDICINE_ID,
  expiry_date: "2030-01-01",
  quantity: 50,
}

describe("batch inventory controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits batch.created once after a successful create and never without a store", async () => {
    service.create.mockResolvedValue({ id: "batch-1" })
    const { reply, send, status } = makeReply()

    await batchInventoryController.create(
      { storeId: "store-1", userId: "user-1", body: createBody } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "batch.created", { id: "batch-1" })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "batch-1" })

    await batchInventoryController.create(
      { userId: "user-1", body: createBody } as unknown as FastifyRequest,
      makeReply().reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits batch.updated once after a successful update", async () => {
    service.update.mockResolvedValue({ id: "batch-1" })
    const { reply } = makeReply()

    await batchInventoryController.update(
      {
        storeId: "store-1",
        userId: "user-1",
        params: { id: "batch-1" },
        body: { quantity: 40 },
      } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "batch.updated", { id: "batch-1" })
  })

  it("emits nothing when the service rejects", async () => {
    service.update.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      batchInventoryController.update(
        {
          storeId: "store-1",
          userId: "user-1",
          params: { id: "batch-1" },
          body: { quantity: 40 },
        } as unknown as FastifyRequest,
        reply,
      ),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
