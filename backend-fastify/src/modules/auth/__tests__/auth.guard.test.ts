// Guard test: the active store and role of every authenticated request come from the membership.

import { describe, it, expect, vi, beforeEach } from "vitest"
import type { FastifyRequest } from "fastify"

const businessRepository = vi.hoisted(() => ({
  findStoreAccess: vi.fn(),
  findStoreInfo: vi.fn(),
  findDefaultMembership: vi.fn(),
  findMembership: vi.fn(),
  primaryStoreId: vi.fn(),
}))

const userRepository = vi.hoisted(() => ({
  findById: vi.fn(),
}))

vi.mock("@/modules/businesses/infrastructure/businesses.drizzle.repository", () => ({
  BusinessRepository: businessRepository,
}))

vi.mock("../infrastructure/auth.repository", () => ({
  authRepository: {
    user: userRepository,
    store: {},
    account: {},
    session: {},
    verification: {},
  },
}))

vi.mock("../application/common/auth.utils", () => ({
  getUserIdFromCookies: vi.fn(),
  getUserIdFromBearerToken: vi.fn(),
  resolveCurrentUserId: vi.fn(),
}))

import { authGuard } from "../application/common/auth.guard"
import { getUserIdFromBearerToken, getUserIdFromCookies } from "../application/common/auth.utils"
import { UnauthorizedError } from "@/core/errors/AppError"
import { makeStore, makeStoreAccess, makeMembership } from "@/modules/businesses/__tests__/helpers"

const makeRequest = () => ({ cookies: {}, headers: {} }) as unknown as FastifyRequest

describe("authGuard", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getUserIdFromCookies).mockReturnValue({
      userId: null,
      role: null,
      storeId: null,
      storeName: null,
    })
  })

  it("rejects a request without a valid token", async () => {
    vi.mocked(getUserIdFromBearerToken).mockReturnValue({
      userId: null,
      role: null,
      storeId: null,
      storeName: null,
    })

    await expect(authGuard(makeRequest(), {} as never)).rejects.toThrow(UnauthorizedError)
  })

  it("takes the role and store name from the membership of the claimed store", async () => {
    vi.mocked(getUserIdFromBearerToken).mockReturnValue({
      userId: "user-1",
      role: "admin",
      storeId: "store-2",
      storeName: "Nombre del token",
    })
    vi.mocked(businessRepository.findStoreAccess).mockResolvedValue(
      makeStoreAccess({ id: "store-2", name: "Sucursal Norte", role: "cajero", is_primary: false }),
    )
    const request = makeRequest()

    await authGuard(request, {} as never)

    expect(businessRepository.findStoreAccess).toHaveBeenCalledWith("user-1", "store-2")
    expect(request.userId).toBe("user-1")
    expect(request.userRole).toBe("cajero")
    expect(request.storeId).toBe("store-2")
    expect(request.storeName).toBe("Sucursal Norte")
  })

  it("falls back to the session membership when the token carries no store", async () => {
    vi.mocked(getUserIdFromCookies).mockReturnValue({
      userId: "user-1",
      role: "admin",
      storeId: null,
      storeName: null,
    })
    vi.mocked(userRepository.findById).mockResolvedValue({
      id: "user-1",
      store_id: "store-own",
      role: "cajero",
    })
    vi.mocked(businessRepository.findDefaultMembership).mockResolvedValue(
      makeMembership({ store_id: "store-default", role: "farmaceutico", is_default: true }),
    )
    vi.mocked(businessRepository.findStoreInfo).mockResolvedValue(
      makeStore({ id: "store-default", name: "Sucursal Default", is_primary: false }),
    )
    const request = makeRequest()

    await authGuard(request, {} as never)

    expect(request.storeId).toBe("store-default")
    expect(request.userRole).toBe("farmaceutico")
    expect(request.storeName).toBe("Sucursal Default")
  })
})
