/**
 * Pruebas del esquema compartido de booleanos de query string.
 * Verifica los valores aceptados, el paso de undefined y el rechazo del resto.
 */
import { describe, expect, it } from "vitest"
import { optionalQueryBoolean, queryBoolean } from "../validation/query-boolean"

const expectedMessage = "El valor debe ser un booleano válido: true, false, 1 o 0"

describe("queryBoolean", () => {
  it("convierte los strings de query string a sus valores booleanos", () => {
    expect(queryBoolean.parse("true")).toBe(true)
    expect(queryBoolean.parse("false")).toBe(false)
    expect(queryBoolean.parse("1")).toBe(true)
    expect(queryBoolean.parse("0")).toBe(false)
  })

  it("deja pasar los booleanos reales", () => {
    expect(queryBoolean.parse(true)).toBe(true)
    expect(queryBoolean.parse(false)).toBe(false)
  })

  it("rechaza valores no booleanos con un mensaje en español", () => {
    const result = queryBoolean.safeParse("yes")

    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues).toHaveLength(1)
    expect(result.error.issues[0].message).toBe(expectedMessage)
  })
})

describe("optionalQueryBoolean", () => {
  it("convierte los strings de query string a sus valores booleanos", () => {
    expect(optionalQueryBoolean.parse("true")).toBe(true)
    expect(optionalQueryBoolean.parse("false")).toBe(false)
    expect(optionalQueryBoolean.parse("1")).toBe(true)
    expect(optionalQueryBoolean.parse("0")).toBe(false)
  })

  it("deja pasar los booleanos reales", () => {
    expect(optionalQueryBoolean.parse(true)).toBe(true)
    expect(optionalQueryBoolean.parse(false)).toBe(false)
  })

  it("mantiene undefined cuando el filtro no se envía", () => {
    expect(optionalQueryBoolean.parse(undefined)).toBeUndefined()
  })

  it("rechaza valores no booleanos", () => {
    const invalidValues = ["yes", "", "TRUE", "2"]

    for (const value of invalidValues) {
      const result = optionalQueryBoolean.safeParse(value)

      expect(result.success).toBe(false)
      if (result.success) continue
      expect(result.error.issues[0].message).toBe(expectedMessage)
    }
  })
})
