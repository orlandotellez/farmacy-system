// Controller test: inventory movement creation emits one SSE event and stays silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const MEDICINE_ID = "11111111-1111-1111-1111-111111111111"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/inventory.service", () => ({ createInventoryService: () => service }))
vi.mock("../infrastructure/inventory.drizzle.repository", () => ({ InventoryRepository: {} }))
vi.mock("@/modules/medicines/infrastructure/medicines.drizzle.repository", () => ({ MedicineRepository: {} }))

import { inventoryController } from "../presentation/inventory.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

const movementBody = { medicine_id: MEDICINE_ID, movement_type: "entrada", quantity: 20 }

describe("inventory controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits inventory.movement.created with the medicine id and never without a store", async () => {
    service.create.mockResolvedValue({ id: "movement-1", medicine_id: MEDICINE_ID })
    const { reply, send, status } = makeReply()

    await inventoryController.createMovement(
      { storeId: "store-1", userId: "user-1", body: movementBody } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "inventory.movement.created", {
      id: "movement-1",
      medicine_id: MEDICINE_ID,
    })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "movement-1", medicine_id: MEDICINE_ID })

    await inventoryController.createMovement(
      { userId: "user-1", body: movementBody } as unknown as FastifyRequest,
      makeReply().reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits nothing when the service rejects", async () => {
    service.create.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      inventoryController.createMovement(
        { storeId: "store-1", userId: "user-1", body: movementBody } as unknown as FastifyRequest,
        reply,
      ),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
