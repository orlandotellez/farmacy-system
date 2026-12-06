import { describe, it, expect, vi, beforeEach } from "vitest"
import { PgDialect } from "drizzle-orm/pg-core"
import type { SQL } from "drizzle-orm"
import { SupplierRepository } from "../infrastructure/suppliers.drizzle.repository"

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

function whereClauses() {
  return harness.calls.filter((call) => call.method === "where").map((call) => render(call.args[0]))
}

function setPayload(): Record<string, unknown> {
  const call = harness.calls.find((entry) => entry.method === "set")
  return (call?.args[0] ?? {}) as Record<string, unknown>
}

function valuesPayload(): Record<string, unknown> {
  const call = harness.calls.find((entry) => entry.method === "values")
  return (call?.args[0] ?? {}) as Record<string, unknown>
}

function supplierRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "sup-1",
    name: "Distribuidora Norte",
    company: null,
    ruc: null,
    contactName: null,
    email: null,
    phone: null,
    address: null,
    notes: null,
    isActive: true,
    storeId: "store-1",
    businessId: null,
    createdAt: new Date("2026-01-15T10:00:00Z"),
    updatedAt: new Date("2026-01-15T10:00:00Z"),
    deletedAt: null,
    medicine_count: 0,
    ...overrides,
  }
}

const businessOfStore = `(select business_id from store where id = ?)`
const sameBusiness = `"supplier"."business_id" = (select business_id from store where id = ?)`
const legacySameStore = `"supplier"."business_id" is null and "supplier"."store_id" in (select id from store where business_id = (select business_id from store where id = ?))`
const storeWithoutBusiness = `(select business_id from store where id = ?) is null and "supplier"."store_id" = ?`

describe("SupplierRepository business scope", () => {
  beforeEach(() => {
    harness.reset()
  })

  describe("list", () => {
    it("scopes rows to the stores of the caller's business instead of the single store", async () => {
      harness.setRows([supplierRow()])

      await SupplierRepository.findAll({ storeId: "store-1", page: 1, limit: 10 })

      const clauses = whereClauses()
      expect(clauses).toHaveLength(2)
      for (const clause of clauses) {
        expect(clause.sql).toContain(sameBusiness)
        expect(clause.sql).toContain(legacySameStore)
        expect(clause.sql).toContain(storeWithoutBusiness)
        expect(clause.params.every((param) => param === "store-1")).toBe(true)
      }
    })

    it("keeps the deleted_at, is_active and search filters", async () => {
      harness.setRows([supplierRow()])

      await SupplierRepository.findAll({ storeId: "store-1", is_active: true, search: "norte" })

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(`"supplier"."deleted_at" is null`)
      expect(clause?.sql).toContain(`"supplier"."is_active" = ?`)
      expect(clause?.sql).toContain(`"supplier"."name" ilike ?`)
      expect(clause?.params).toContain("%norte%")
    })
  })

  describe("findById", () => {
    it("resolves a supplier of another store of the same business", async () => {
      harness.setRows([supplierRow({ storeId: "store-2" })])

      const result = await SupplierRepository.findById("sup-1", "store-1")

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(sameBusiness)
      expect(clause?.sql).toContain(legacySameStore)
      expect(clause?.params[0]).toBe("sup-1")
      expect(clause?.params.slice(1).every((param) => param === "store-1")).toBe(true)
      expect(result?.id).toBe("sup-1")
    })
  })

  describe("findByRuc", () => {
    it("scopes the duplicate check to the business", async () => {
      harness.setRows([])

      await SupplierRepository.findByRuc("123456789", "store-1")

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(sameBusiness)
      expect(clause?.sql).toContain(legacySameStore)
      expect(clause?.params).toContain("123456789")
      expect(clause?.params).toContain("store-1")
    })
  })

  describe("create", () => {
    it("writes the business of the store that creates the supplier", async () => {
      harness.setRows([supplierRow()])

      await SupplierRepository.create({ name: "Distribuidora Norte" }, "store-1")

      const values = valuesPayload()
      expect(values.storeId).toBe("store-1")
      const businessId = render(values.businessId)
      expect(businessId.sql).toBe(businessOfStore)
      expect(businessId.params).toEqual(["store-1"])
    })
  })

  describe("update", () => {
    it("scopes the row to the business and normalises a historic business_id", async () => {
      harness.setRows([supplierRow({ businessId: "business-1" })])

      await SupplierRepository.update("sup-1", { name: "Norte SA" }, "store-1")

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(sameBusiness)
      expect(clause?.sql).toContain(legacySameStore)

      const businessId = render(setPayload().businessId)
      expect(businessId.sql).toBe(`coalesce(business_id, (select business_id from store where id = ?))`)
      expect(businessId.params).toEqual(["store-1"])
    })

    it("still updates only the fields present in the payload", async () => {
      harness.setRows([supplierRow()])

      await SupplierRepository.update("sup-1", { name: "Norte SA" }, "store-1")

      const payload = setPayload()
      expect(payload.name).toBe("Norte SA")
      expect("company" in payload).toBe(false)
      expect("ruc" in payload).toBe(false)
    })
  })

  describe("softDelete", () => {
    it("scopes the delete to the business", async () => {
      await SupplierRepository.softDelete("sup-1", "store-1")

      const [clause] = whereClauses()
      expect(clause?.sql).toContain(sameBusiness)
      expect(clause?.sql).toContain(legacySameStore)
      expect(setPayload().deletedAt).toBeInstanceOf(Date)
    })
  })
})
