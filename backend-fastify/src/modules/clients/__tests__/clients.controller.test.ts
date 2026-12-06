// Controller test: client mutations emit one SSE event and stay silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/clients.service", () => ({ createClientService: () => service }))
vi.mock("../infrastructure/clients.drizzle.repository", () => ({ ClientRepository: {} }))

import { clientsController } from "../presentation/clients.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

describe("clients controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits client.created once after a successful create and never without a store", async () => {
    service.create.mockResolvedValue({ id: "client-1" })
    const { reply, send, status } = makeReply()

    await clientsController.create({ storeId: "store-1", body: { full_name: "Ana Pérez" } } as unknown as FastifyRequest, reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "client.created", { id: "client-1" })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "client-1" })

    await clientsController.create({ body: { full_name: "Ana Pérez" } } as unknown as FastifyRequest, makeReply().reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits client.updated once after a successful update", async () => {
    service.update.mockResolvedValue({ id: "client-1" })
    const { reply } = makeReply()

    await clientsController.update(
      { storeId: "store-1", params: { id: "client-1" }, body: { phone: "0999999999" } } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "client.updated", { id: "client-1" })
  })

  it("emits nothing when the service rejects", async () => {
    service.create.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      clientsController.create({ storeId: "store-1", body: { full_name: "Ana Pérez" } } as unknown as FastifyRequest, reply),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
