// Events controller: hands an authenticated request to the SSE hub exactly once.
import type { FastifyReply, FastifyRequest } from "fastify"
import { handleSseConnection } from "@/config/sse"

export const eventsController = {
  stream: async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    handleSseConnection(request, reply)
  },
}
