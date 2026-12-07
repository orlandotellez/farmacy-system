// Guard test: a token that claims an archived store is rejected instead of silently adopting another one.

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
import {
  STORE_ARCHIVED_CODE,
  STORE_ARCHIVED_MESSAGE,
} from "@/modules/businesses/domain/businesses.errors"
import { makeMembership, makeStore } from "@/modules/businesses/__tests__/helpers"

const makeRequest = () => ({ cookies: {}, headers: {} }) as unknown as FastifyRequest

describe("authGuard with an archived store", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getUserIdFromCookies).mockReturnValue({
      userId: null,
      role: null,
      storeId: null,
      storeName: null,
    })
  })

  it("rejects a token that claims an archived store without adopting any store", async () => {
    vi.mocked(getUserIdFromBearerToken).mockReturnValue({
      userId: "user-1",
      role: "admin",
      storeId: "store-archived",
      storeName: "Sucursal Vieja",
    })
    businessRepository.findStoreInfo.mockResolvedValue(
      makeStore({
        id: "store-archived",
        name: "Sucursal Vieja",
        is_primary: false,
        deleted_at: new Date("2026-02-01T00:00:00Z"),
      }),
    )
    const request = makeRequest()

    await expect(authGuard(request, {} as never)).rejects.toMatchObject({
      statusCode: 403,
      code: STORE_ARCHIVED_CODE,
      message: STORE_ARCHIVED_MESSAGE,
    })
    expect(STORE_ARCHIVED_CODE).toBe("STORE_ARCHIVED")
    expect(STORE_ARCHIVED_MESSAGE).toBe(
      "Esta sucursal está archivada: no se puede vender, abrir caja ni editar. Su historial sigue disponible.",
    )
    expect(request.storeId).toBeUndefined()
    expect(request.storeName).toBeUndefined()
    expect(request.userRole).toBeUndefined()
    expect(businessRepository.findStoreAccess).not.toHaveBeenCalled()
    expect(userRepository.findById).not.toHaveBeenCalled()
  })

  it("keeps the fallback for a token whose store no longer grants access", async () => {
    vi.mocked(getUserIdFromCookies).mockReturnValue({
      userId: "user-1",
      role: "admin",
      storeId: "store-gone",
      storeName: "Sucursal Borrada",
    })
    businessRepository.findStoreInfo.mockImplementation(async (id: string) =>
      id === "store-default"
        ? makeStore({ id: "store-default", name: "Sucursal Default", is_primary: false })
        : null,
    )
    businessRepository.findStoreAccess.mockResolvedValue(null)
    userRepository.findById.mockResolvedValue({
      id: "user-1",
      store_id: "store-own",
      role: "cajero",
    })
    businessRepository.findDefaultMembership.mockResolvedValue(
      makeMembership({ store_id: "store-default", role: "farmaceutico", is_default: true }),
    )
    const request = makeRequest()

    await authGuard(request, {} as never)

    expect(request.storeId).toBe("store-default")
    expect(request.userRole).toBe("farmaceutico")
    expect(request.storeName).toBe("Sucursal Default")
  })
})
