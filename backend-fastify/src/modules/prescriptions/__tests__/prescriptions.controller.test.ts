// Controller test: prescription mutations emit one SSE event and stay silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const MEDICINE_ID = "11111111-1111-1111-1111-111111111111"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  validate: vi.fn(),
  delete: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/prescriptions.service", () => ({ createPrescriptionService: () => service }))
vi.mock("../infrastructure/prescriptions.drizzle.repository", () => ({ PrescriptionRepository: {} }))

import { prescriptionsController } from "../presentation/prescriptions.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

const createBody = { number: "RX-001", items: [{ medicine_id: MEDICINE_ID, quantity: 1 }] }

describe("prescriptions controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits prescription.created once after a successful create and never without a store", async () => {
    service.create.mockResolvedValue({ id: "prescription-1" })
    const { reply, send, status } = makeReply()

    await prescriptionsController.create({ storeId: "store-1", body: createBody } as unknown as FastifyRequest, reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "prescription.created", { id: "prescription-1" })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "prescription-1" })

    await prescriptionsController.create({ body: createBody } as unknown as FastifyRequest, makeReply().reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits prescription.validated once after a successful validate", async () => {
    service.validate.mockResolvedValue({ id: "prescription-1", status: "validada" })
    const { reply } = makeReply()

    await prescriptionsController.validate(
      {
        storeId: "store-1",
        userId: "user-1",
        params: { id: "prescription-1" },
        body: { authorized_items: [{ medicine_id: MEDICINE_ID, quantity: 1 }] },
      } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "prescription.validated", { id: "prescription-1" })
  })

  it("emits nothing when the service rejects", async () => {
    service.validate.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      prescriptionsController.validate(
        { storeId: "store-1", userId: "user-1", params: { id: "prescription-1" }, body: {} } as unknown as FastifyRequest,
        reply,
      ),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
