// SSE endpoint for store realtime events; only authGuard runs because a stream must open
// even when the store context is missing — the hub then keeps it alive with heartbeats, unsubscribed.
import type { FastifyInstance, FastifyPluginOptions } from "fastify"
import { eventsController } from "./events.controller"
import { authGuard } from "@/modules/auth/application/common/auth.guard"

export const eventsRoutes = async (fastify: FastifyInstance, _opts: FastifyPluginOptions) => {
  fastify.get(
    "/events",
    { preHandler: [authGuard] },
    eventsController.stream
  )
}
