// Controller test: printer mutations emit one SSE event and stay silent on failure.
import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const PRINTER_ID = "11111111-1111-1111-1111-111111111111"

const sseEmit = vi.hoisted(() => vi.fn())
const service = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  setAsDefault: vi.fn(),
}))

vi.mock("@/config/sse", () => ({ sseEmit }))
vi.mock("../application/printers.service", () => ({ createPrintersService: () => service }))
vi.mock("../infrastructure/printers.drizzle.repository", () => ({ PrinterRepository: {} }))

import { printersController } from "../presentation/printers.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, send, status }
}

const createBody = {
  name: "Caja principal",
  role: "receipt",
  paper_width: 80,
  connection_type: "net",
  address: "192.168.1.10",
  port: 9100,
}

describe("printers controller SSE", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("emits printer.created once after a successful create and never without a store", async () => {
    service.create.mockResolvedValue({ id: PRINTER_ID })
    const { reply, send, status } = makeReply()

    await printersController.create({ storeId: "store-1", body: createBody } as unknown as FastifyRequest, reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "printer.created", { id: PRINTER_ID })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: PRINTER_ID })

    await printersController.create({ body: createBody } as unknown as FastifyRequest, makeReply().reply)

    expect(sseEmit).toHaveBeenCalledTimes(1)
  })

  it("emits printer.updated once after a successful setAsDefault", async () => {
    service.setAsDefault.mockResolvedValue({ id: PRINTER_ID, is_default: true })
    const { reply } = makeReply()

    await printersController.setAsDefault(
      { storeId: "store-1", params: { id: PRINTER_ID }, body: { role: "receipt" } } as unknown as FastifyRequest,
      reply,
    )

    expect(sseEmit).toHaveBeenCalledTimes(1)
    expect(sseEmit).toHaveBeenCalledWith("store-1", "printer.updated", { id: PRINTER_ID })
  })

  it("emits nothing when the service rejects", async () => {
    service.create.mockRejectedValue(new Error("boom"))
    const { reply } = makeReply()

    await expect(
      printersController.create({ storeId: "store-1", body: createBody } as unknown as FastifyRequest, reply),
    ).rejects.toThrow("boom")

    expect(sseEmit).not.toHaveBeenCalled()
  })
})
