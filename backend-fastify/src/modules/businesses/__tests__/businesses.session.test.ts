// Session resolution test: the documented fallback chain from membership to the user row.

import { describe, it, expect, vi, beforeEach } from "vitest"
import { resolveSessionScope } from "../application/common/businesses.session"
import type { IBusinessRepository } from "../domain/businesses.interface"
import { makeMembership, makeStore, makeStoreAccess, mockBusinessRepository } from "./helpers"

const user = { id: "user-1", store_id: "store-own", role: "cajero" as const }

describe("resolveSessionScope", () => {
  let repository: IBusinessRepository

  beforeEach(() => {
    repository = mockBusinessRepository()
  })

  it("prefers the store of the token when the user still belongs to it", async () => {
    vi.mocked(repository.findStoreAccess).mockResolvedValue(
      makeStoreAccess({ id: "store-switched", name: "Sucursal Norte", role: "admin", is_primary: false }),
    )

    const scope = await resolveSessionScope(repository, user, "store-switched")

    expect(scope).toEqual({
      store: expect.objectContaining({ id: "store-switched", name: "Sucursal Norte" }),
      role: "admin",
    })
  })

  it("falls back to the default membership of the user", async () => {
    vi.mocked(repository.findDefaultMembership).mockResolvedValue(
      makeMembership({ store_id: "store-default", role: "farmaceutico" }),
    )
    vi.mocked(repository.findStoreInfo).mockResolvedValue(makeStore({ id: "store-default" }))

    const scope = await resolveSessionScope(repository, user)

    expect(scope).toEqual({ store: expect.objectContaining({ id: "store-default" }), role: "farmaceutico" })
  })

  it("uses the membership of the store on the user row when there is no default", async () => {
    vi.mocked(repository.findDefaultMembership).mockResolvedValue(null)
    vi.mocked(repository.findMembership).mockResolvedValue(
      makeMembership({ store_id: "store-own", role: "bodeguero", is_default: false }),
    )
    vi.mocked(repository.findStoreInfo).mockResolvedValue(makeStore({ id: "store-own", is_primary: false }))

    const scope = await resolveSessionScope(repository, user)

    expect(scope).toEqual({ store: expect.objectContaining({ id: "store-own" }), role: "bodeguero" })
  })

  it("uses the primary store of the business of the user row as last membership fallback", async () => {
    vi.mocked(repository.findDefaultMembership).mockResolvedValue(null)
    vi.mocked(repository.findMembership).mockResolvedValue(null)
    vi.mocked(repository.findStoreInfo).mockImplementation(async (storeId) =>
      storeId === "store-own"
        ? makeStore({ id: "store-own", business_id: "business-1", is_primary: false })
        : makeStore({ id: "store-primary", is_primary: true }),
    )
    vi.mocked(repository.primaryStoreId).mockResolvedValue("store-primary")

    const scope = await resolveSessionScope(repository, user)

    expect(scope).toEqual({ store: expect.objectContaining({ id: "store-primary" }), role: "cajero" })
  })

  it("returns null when the store of the user row no longer exists", async () => {
    vi.mocked(repository.findDefaultMembership).mockResolvedValue(null)
    vi.mocked(repository.findMembership).mockResolvedValue(null)
    vi.mocked(repository.findStoreInfo).mockResolvedValue(null)

    expect(await resolveSessionScope(repository, user)).toBeNull()
  })
})
