import { AppError } from "@/core/errors/AppError";
import { FastifyError, FastifyReply, FastifyRequest } from "fastify"
import { ZodError } from "zod"

const CLIENT_ERROR_CODES: Record<number, string> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  405: "METHOD_NOT_ALLOWED",
  408: "REQUEST_TIMEOUT",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  415: "UNSUPPORTED_MEDIA_TYPE",
  422: "UNPROCESSABLE_ENTITY",
  429: "TOO_MANY_REQUESTS",
}

const CLIENT_ERROR_MESSAGES: Record<number, string> = {
  400: "Solicitud inválida",
  401: "No autorizado",
  403: "Acceso denegado",
  404: "No encontrado",
  405: "Método no permitido",
  408: "Tiempo de espera agotado",
  409: "Conflicto",
  413: "Solicitud demasiado grande",
  415: "Tipo de contenido no soportado",
  422: "Entidad no procesable",
  429: "Demasiadas solicitudes",
}

export const errorHandler = (
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
) => {
  if (error instanceof ZodError || ("code" in error && error.code === "FST_ERR_VALIDATION")) {
    const validation = "validation" in error && Array.isArray(error.validation) ? error.validation : [];
    const first = error instanceof ZodError ? error.errors[0] : validation[0];
    return reply.status(400).send({
      message: first?.message ?? "Datos inválidos",
      code: "VALIDATION_ERROR",
    });
  }

  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      message: error.message,
      ...(error.code ? { code: error.code } : {}),
    })
  }

  // Errores de Fastify con status code de cliente (body inválido, rate limit, etc.)
  // Se respeta el código pero se oculta el mensaje original (puede revelar detalles).
  if ("statusCode" in error && typeof error.statusCode === "number" && error.statusCode >= 400 && error.statusCode < 500) {
    request.log.warn(error);
    return reply.status(error.statusCode).send({
      message: CLIENT_ERROR_MESSAGES[error.statusCode] ?? "Solicitud inválida",
      code: CLIENT_ERROR_CODES[error.statusCode] ?? "BAD_REQUEST",
    })
  }

  request.log.error(error);
  return reply.status(500).send({
    message: "Error interno del servidor",
    code: "INTERNAL_ERROR",
  });
}

export const notFoundHandler = (
  _request: FastifyRequest,
  reply: FastifyReply,
) => {
  reply.status(404).send({
    message: "Recurso no encontrado",
    code: "NOT_FOUND",
    statusCode: 404
  })
}
