// Controller test: user mutations emit one SSE event and stay silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  getById: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/users.service", () => ({ createUserService: () => service }))
vi.mock("../infrastructure/users.drizzle.repository", () => ({ UserRepository: {} }))

import { usersController } from "../presentation/users.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

const createBody = { name: "Ana Pérez", email: "ana@farmacia.ec", password: "secreto123" }

describe("users controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits user.created once after a successful create and never without a store", async () => {
    service.create.mockResolvedValue({ id: "user-2" })
    const { reply, send, status } = makeReply()

    await usersController.create({ storeId: "store-1", body: createBody } as unknown as FastifyRequest, reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "user.created", { id: "user-2" })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "user-2" })

    await usersController.create({ body: createBody } as unknown as FastifyRequest, makeReply().reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits user.updated once after a successful update", async () => {
    service.update.mockResolvedValue({ id: "user-2" })
    const { reply } = makeReply()

    await usersController.update(
      { storeId: "store-1", params: { id: "user-2" }, body: { name: "Ana María" } } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "user.updated", { id: "user-2" })
  })

  it("emits nothing when the service rejects", async () => {
    service.create.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      usersController.create({ storeId: "store-1", body: createBody } as unknown as FastifyRequest, reply),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
