// Controller test: category mutations emit one SSE event and stay silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/categories.service", () => ({ createCategoryService: () => service }))
vi.mock("../infrastructure/categories.drizzle.repository", () => ({ CategoryRepository: {} }))

import { categoriesController } from "../presentation/categories.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

describe("categories controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits category.created once after a successful create and never without a store", async () => {
    service.create.mockResolvedValue({ id: "category-1" })
    const { reply, send, status } = makeReply()

    await categoriesController.create({ storeId: "store-1", body: { name: "Analgésicos" } } as unknown as FastifyRequest, reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "category.created", { id: "category-1" })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "category-1" })

    await categoriesController.create({ body: { name: "Analgésicos" } } as unknown as FastifyRequest, makeReply().reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits category.updated once after a successful update", async () => {
    service.update.mockResolvedValue({ id: "category-1", name: "Antiinflamatorios" })
    const { reply } = makeReply()

    await categoriesController.update(
      { storeId: "store-1", params: { id: "category-1" }, body: { name: "Antiinflamatorios" } } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "category.updated", { id: "category-1" })
  })

  it("emits nothing when the service rejects", async () => {
    service.create.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      categoriesController.create({ storeId: "store-1", body: { name: "Analgésicos" } } as unknown as FastifyRequest, reply),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
