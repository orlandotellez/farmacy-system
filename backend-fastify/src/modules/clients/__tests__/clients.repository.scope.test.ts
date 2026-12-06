import { describe, it, expect, vi, beforeEach } from "vitest"
import { PgDialect } from "drizzle-orm/pg-core"
import type { SQL } from "drizzle-orm"
import { ClientRepository } from "../infrastructure/clients.drizzle.repository"

const harness = vi.hoisted(() => {
  type Call = { method: string; args: unknown[] }
  const calls: Call[] = []
  let rows: unknown[] = []
  let builder: unknown

  const record = (method: string) => (...args: unknown[]) => {
    calls.push({ method, args })
    return builder
  }

  builder = new Proxy({}, {
    get(_target, prop) {
      if (prop === "then") {
        return (resolve: (value: unknown) => void) => resolve(rows)
      }
      return record(String(prop))
    },
  })

  const db = {
    select: record("select"),
    insert: record("insert"),
    update: record("update"),
    delete: record("delete"),
  }

  return {
    db,
    calls,
    setRows(next: unknown[]) {
      rows = next
    },
    reset() {
      calls.length = 0
      rows = []
    },
  }
})

vi.mock("@/index", () => ({ db: harness.db }))

const dialect = new PgDialect()

function normalise(sqlText: string): string {
  return sqlText.replace(/\$\d+/g, "?").replace(/\s+/g, " ").trim()
}

function render(value: unknown): { sql: string; params: unknown[] } {
  const query = dialect.sqlToQuery(value as SQL)
  return { sql: normalise(query.sql), params: query.params }
}

function renderedCalls(method: string): { sql: string; params: unknown[] }[] {
  return harness.calls.filter((call) => call.method === method).map((call) => render(call.args[0]))
}

function whereClauses() {
  return renderedCalls("where")
}

function setPayload(): Record<string, unknown> {
  const call = harness.calls.find((entry) => entry.method === "set")
  return (call?.args[0] ?? {}) as Record<string, unknown>
}

function valuesPayload(): Record<string, unknown> {
  const call = harness.calls.find((entry) => entry.method === "values")
  return (call?.args[0] ?? {}) as Record<string, unknown>
}

function clientRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "client-1",
    fullName: "Juan Perez",
    documentType: "cedula",
    documentNumber: null,
    phone: null,
    email: null,
    address: null,
    birthDate: null,
    sex: null,
    allergies: null,
    chronicDiseases: null,
    observations: null,
    isFrequent: false,
    storeId: "store-1",
    businessId: null,
    createdAt: new Date("2026-01-15T10:00:00Z"),
    updatedAt: new Date("2026-01-15T10:00:00Z"),
    deletedAt: null,
    ...overrides,
  }
}

const businessOfStore = `(select business_id from store where id = ?)`
const sameBusiness = `"client"."business_id" = (select business_id from store where id = ?)`
const legacySameStore = `"client"."business_id" is null and "client"."store_id" in (select id from store where business_id = (select business_id from store where id = ?))`
const storeWithoutBusiness = `(select business_id from store where id = ?) is null and "client"."store_id" = ?`
const sameBusinessStores = `"sale"."store_id" in (select id from store where business_id = (select business_id from store where id = ?))`
const sameBusinessPrescriptionStores = `"prescription"."store_id" in (select id from store where business_id = (select business_id from store where id = ?))`

describe("ClientRepository business scope", () => {
  beforeEach(() => {
    harness.reset()
  })

  describe("list", () => {
    it("scopes rows to the stores of the caller's business instead of the single store", async () => {
      harness.setRows([clientRow()])

      await ClientRepository.findAll({ storeId: "store-1", page: 1, limit: 10 })

      const clauses = whereClauses()
      expect(clauses).toHaveLength(2)
      for (const clause of clauses) {
        expect(clause.sql).toContain(sameBusiness)
        expect(clause.sql).toContain(legacySameStore)
        expect(clause.sql).toContain(storeWithoutBusiness)
        expect(clause.params.every((param) => param === "store-1")).toBe(true)
      }
    })

    it("keeps the deleted_at, is_frequent and search filters", async () => {
      harness.setRows([clientRow()])

      await ClientRepository.findAll({ storeId: "store-1", is_frequent: true, search: "juan" })

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(`"client"."deleted_at" is null`)
      expect(clause?.sql).toContain(`"client"."is_frequent" = ?`)
      expect(clause?.sql).toContain(`"client"."full_name" ilike ?`)
      expect(clause?.params).toContain(true)
      expect(clause?.params).toContain("%juan%")
    })
  })

  describe("findById", () => {
    it("resolves a client of another store of the same business", async () => {
      harness.setRows([clientRow({ storeId: "store-2" })])

      const result = await ClientRepository.findById("client-1", "store-1")

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(sameBusiness)
      expect(clause?.sql).toContain(legacySameStore)
      expect(clause?.params[0]).toBe("client-1")
      expect(clause?.params.slice(1).every((param) => param === "store-1")).toBe(true)
      expect(result?.id).toBe("client-1")
    })

    it("keeps the id and deleted_at filters", async () => {
      harness.setRows([clientRow()])

      await ClientRepository.findById("client-1", "store-1")

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(`"client"."id" = ?`)
      expect(clause?.sql).toContain(`"client"."deleted_at" is null`)
      expect(clause?.params).toContain("client-1")
    })
  })

  describe("create", () => {
    it("writes the business of the store that creates the client", async () => {
      harness.setRows([clientRow()])

      await ClientRepository.create({ full_name: "Juan Perez" }, "store-1")

      const values = valuesPayload()
      expect(values.storeId).toBe("store-1")
      const businessId = render(values.businessId)
      expect(businessId.sql).toBe(businessOfStore)
      expect(businessId.params).toEqual(["store-1"])
    })
  })

  describe("update", () => {
    it("scopes the row to the business and normalises a historic business_id", async () => {
      harness.setRows([clientRow({ businessId: "business-1" })])

      await ClientRepository.update("client-1", { phone: "555" }, "store-1")

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(sameBusiness)
      expect(clause?.sql).toContain(legacySameStore)

      const businessId = render(setPayload().businessId)
      expect(businessId.sql).toBe(`coalesce(business_id, (select business_id from store where id = ?))`)
      expect(businessId.params).toEqual(["store-1"])
    })

    it("still updates only the fields present in the payload", async () => {
      harness.setRows([clientRow()])

      await ClientRepository.update("client-1", { phone: "555" }, "store-1")

      const payload = setPayload()
      expect(payload.phone).toBe("555")
      expect("fullName" in payload).toBe(false)
      expect("email" in payload).toBe(false)
    })
  })

  describe("softDelete", () => {
    it("scopes the delete to the business", async () => {
      await ClientRepository.softDelete("client-1", "store-1")

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(sameBusiness)
      expect(clause?.sql).toContain(legacySameStore)
      expect(setPayload().deletedAt).toBeInstanceOf(Date)
    })
  })

  describe("history reads", () => {
    it("reads sales from every store of the business", async () => {
      harness.setRows([])

      await ClientRepository.findSalesByClient("client-1", "store-1")

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(sameBusinessStores)
      expect(clause?.sql).toContain(`"sale"."store_id" = ?`)
      expect(clause?.sql).toContain(`"sale"."status" = ?`)
      expect(clause?.params).toContain("store-1")
      expect(clause?.params).toContain("completada")
    })

    it("reads prescriptions from every store of the business", async () => {
      harness.setRows([])

      await ClientRepository.findPrescriptionsByClient("client-1", "store-1")

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(sameBusinessPrescriptionStores)
      expect(clause?.sql).toContain(`"prescription"."deleted_at" is null`)
      expect(clause?.params).toContain("store-1")
    })

    it("reads frequent products from the sales of the business", async () => {
      harness.setRows([{ id: "sale-1" }])

      await ClientRepository.findFrequentProductsByClient("client-1", "store-1")

      const clauses = whereClauses()
      expect(clauses[0]?.sql).toContain(sameBusinessStores)
      expect(clauses[0]?.params).toContain("store-1")
    })
  })
})
