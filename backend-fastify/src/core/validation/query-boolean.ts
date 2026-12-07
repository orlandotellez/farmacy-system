/**
 * Esquema compartido para filtros booleanos que llegan por query string.
 * Traduce "true"/"false"/"1"/"0" y booleanos reales a booleano, y rechaza el resto.
 */
import { z } from "zod"

const QUERY_BOOLEAN_MESSAGE = "El valor debe ser un booleano válido: true, false, 1 o 0"

export const queryBoolean = z.preprocess((value) => {
  if (value === "true" || value === "1") return true
  if (value === "false" || value === "0") return false
  return value
}, z.boolean({ errorMap: () => ({ message: QUERY_BOOLEAN_MESSAGE }) }))

export const optionalQueryBoolean = queryBoolean.optional()
