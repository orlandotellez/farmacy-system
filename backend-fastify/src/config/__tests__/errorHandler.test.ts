// Error handler test: every body carries a stable code, including validation, business and fallback errors.

import { describe, it, expect, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"
import { ZodError, ZodIssueCode } from "zod"
import { errorHandler, notFoundHandler } from "../errorHandler"
import {
  StoreAccessDeniedError,
  StoreManageForbiddenError,
  StoreNameTakenError,
  StorePrimaryArchiveForbiddenError,
} from "@/modules/businesses/domain/businesses.errors"

const makeRequest = () =>
  ({ log: { warn: vi.fn(), error: vi.fn() } }) as unknown as FastifyRequest

const makeReply = () => {
  const send = vi.fn()
  const status = vi.fn(() => ({ send }))
  return { reply: { status, send } as unknown as FastifyReply, status, send }
}

describe("errorHandler", () => {
  it.each([
    {
      name: "STORE_ACCESS_DENIED",
      error: new StoreAccessDeniedError(),
      status: 403,
      code: "STORE_ACCESS_DENIED",
      message: "No tenés acceso a esa sucursal.",
    },
    {
      name: "STORE_MANAGE_FORBIDDEN",
      error: new StoreManageForbiddenError(),
      status: 403,
      code: "STORE_MANAGE_FORBIDDEN",
      message: "Solo el administrador de la sucursal principal puede gestionar sucursales",
    },
    {
      name: "STORE_NAME_TAKEN",
      error: new StoreNameTakenError(),
      status: 409,
      code: "STORE_NAME_TAKEN",
      message: "A store with this name already exists",
    },
    {
      name: "STORE_PRIMARY_ARCHIVE_FORBIDDEN",
      error: new StorePrimaryArchiveForbiddenError(),
      status: 409,
      code: "STORE_PRIMARY_ARCHIVE_FORBIDDEN",
      message:
        "No se puede archivar la sucursal principal del negocio: el negocio perdería su identidad y su licencia",
    },
  ])("responds $status with the $name code", ({ error, status, code, message }) => {
    const request = makeRequest()
    const { reply, status: statusSpy, send } = makeReply()

    errorHandler(error, request, reply)

    expect(statusSpy).toHaveBeenCalledWith(status)
    expect(send).toHaveBeenCalledWith({ message, code })
  })

  it.each([
    {
      name: "zod",
      error: new ZodError([
        { code: ZodIssueCode.custom, message: "Datos inválidos", path: ["name"] },
      ]),
      message: "Datos inválidos",
    },
    {
      name: "fastify",
      error: Object.assign(new Error("body/name must be string"), {
        code: "FST_ERR_VALIDATION",
        statusCode: 400,
        validation: [{ message: "body/name must be string" }],
      }),
      message: "body/name must be string",
    },
  ])("responds 400 VALIDATION_ERROR for the $name validation error", ({ error, message }) => {
    const request = makeRequest()
    const { reply, status: statusSpy, send } = makeReply()

    errorHandler(error as Parameters<typeof errorHandler>[0], request, reply)

    expect(statusSpy).toHaveBeenCalledWith(400)
    expect(send).toHaveBeenCalledWith({ message, code: "VALIDATION_ERROR" })
  })

  it("responds the status code with its stable code for a Fastify client error", () => {
    const request = makeRequest()
    const { reply, status: statusSpy, send } = makeReply()

    errorHandler(
      Object.assign(new Error("Unsupported Media Type: internal detail"), { statusCode: 415 }),
      request,
      reply,
    )

    expect(statusSpy).toHaveBeenCalledWith(415)
    expect(send).toHaveBeenCalledWith({
      message: "Tipo de contenido no soportado",
      code: "UNSUPPORTED_MEDIA_TYPE",
    })
  })

  it("responds 500 INTERNAL_ERROR without leaking the original message", () => {
    const request = makeRequest()
    const { reply, status: statusSpy, send } = makeReply()

    errorHandler(new Error("database exploded"), request, reply)

    expect(statusSpy).toHaveBeenCalledWith(500)
    expect(send).toHaveBeenCalledWith({
      message: "Error interno del servidor",
      code: "INTERNAL_ERROR",
    })
  })
})

describe("notFoundHandler", () => {
  it("responds 404 NOT_FOUND", () => {
    const { reply, status: statusSpy, send } = makeReply()

    notFoundHandler(makeRequest(), reply)

    expect(statusSpy).toHaveBeenCalledWith(404)
    expect(send).toHaveBeenCalledWith({
      message: "Recurso no encontrado",
      code: "NOT_FOUND",
      statusCode: 404,
    })
  })
})
