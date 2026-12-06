// Controller test: the business routes translate the HTTP contract and keep the archived filter.

import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const service = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  archive: vi.fn(),
  cloneCatalog: vi.fn(),
  listStoreSales: vi.fn(),
  getStoreSale: vi.fn(),
  consolidated: vi.fn(),
}))

vi.mock("../application/businesses.service", () => ({ createBusinessService: () => service }))
vi.mock("../infrastructure/businesses.drizzle.repository", () => ({ BusinessRepository: {} }))
vi.mock("@/modules/categories/infrastructure/categories.drizzle.repository", () => ({ CategoryRepository: {} }))
vi.mock("@/modules/medicines/infrastructure/medicines.drizzle.repository", () => ({ MedicineRepository: {} }))
vi.mock("@/modules/sales/infrastructure/sales.drizzle.repository", () => ({ SaleRepository: {} }))
vi.mock("@/modules/sales/application/sales.service", () => ({ createSaleService: () => ({}) }))

import { endOfDay } from "@/core/utils/date"
import { businessesController } from "../presentation/businesses.controller"

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { send, status } as unknown as FastifyReply, send, status }
}

const STORE_ID = "11111111-1111-4111-8111-111111111111"

const request = (overrides?: Record<string, unknown>) =>
  ({ userId: "user-1", userRole: "admin", storeId: "store-primary", ...overrides }) as unknown as FastifyRequest

describe("businesses controller", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("passes include_archived=true through to the service", async () => {
    service.list.mockResolvedValue([])
    const { reply, send } = makeReply()

    await businessesController.list(request({ query: { include_archived: "true" } }), reply)

    expect(service.list).toHaveBeenCalledWith("user-1", { includeArchived: true })
    expect(send).toHaveBeenCalledWith([])
  })

  it("keeps archive filtering off when the flag is absent", async () => {
    service.list.mockResolvedValue([])
    const { reply } = makeReply()

    await businessesController.list(request({ query: {} }), reply)

    expect(service.list).toHaveBeenCalledWith("user-1", { includeArchived: false })
  })

  it("answers 201 with the created store", async () => {
    service.create.mockResolvedValue({ id: "store-2" })
    const { reply, send, status } = makeReply()

    await businessesController.create(
      request({ body: { name: "Sucursal Norte" } }),
      reply,
    )

    expect(service.create).toHaveBeenCalledWith("user-1", "store-primary", {
      name: "Sucursal Norte",
    })
    expect(status).toHaveBeenCalledWith(201)
    expect(send).toHaveBeenCalledWith({ id: "store-2" })
  })

  it("answers 204 without a body when archiving", async () => {
    service.archive.mockResolvedValue(undefined)
    const { reply, send, status } = makeReply()

    await businessesController.archive(request({ params: { storeId: STORE_ID } }), reply)

    expect(service.archive).toHaveBeenCalledWith("user-1", "store-primary", STORE_ID)
    expect(status).toHaveBeenCalledWith(204)
    expect(send).toHaveBeenCalledWith()
  })

  it("serves the branch sales history for the store in the route", async () => {
    service.listStoreSales.mockResolvedValue({ data: [], meta: {} })
    const { reply, send } = makeReply()

    await businessesController.storeSales(
      request({ params: { storeId: STORE_ID }, query: { page: "1" } }),
      reply,
    )

    expect(service.listStoreSales).toHaveBeenCalledWith("user-1", "store-primary", STORE_ID, {
      page: 1,
    })
    expect(send).toHaveBeenCalledWith({ data: [], meta: {} })
  })

  it("maps the consolidated date filters", async () => {
    service.consolidated.mockResolvedValue({ stores: [], totals: {} })
    const { reply, send } = makeReply()

    await businessesController.consolidated(
      request({ query: { start_date: "2026-01-01", end_date: "2026-01-31" } }),
      reply,
    )

    expect(service.consolidated).toHaveBeenCalledWith("user-1", "store-primary", {
      from: new Date("2026-01-01"),
      to: endOfDay("2026-01-31"),
    })
    expect(send).toHaveBeenCalledWith({ stores: [], totals: {} })
  })
})
