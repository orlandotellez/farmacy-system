// Router of `/business`: the authenticated user's stores, store management inside their business,
// catalog clone between branches, branch sales history and the consolidated report.

import type { FastifyInstance, FastifyPluginOptions } from "fastify"
import { authGuard, storeGuard } from "@/modules/auth/application/common/auth.guard"
import { businessesController } from "./businesses.controller"

export const businessesRoutes = async (fastify: FastifyInstance, _opts: FastifyPluginOptions) => {
  fastify.get(
    "/stores",
    { preHandler: [authGuard, storeGuard] },
    businessesController.list,
  )

  fastify.post(
    "/stores",
    { preHandler: [authGuard, storeGuard] },
    businessesController.create,
  )

  fastify.patch(
    "/stores/:storeId",
    { preHandler: [authGuard, storeGuard] },
    businessesController.update,
  )

  fastify.delete(
    "/stores/:storeId",
    { preHandler: [authGuard, storeGuard] },
    businessesController.archive,
  )

  fastify.post(
    "/stores/:storeId/clone-catalog",
    { preHandler: [authGuard, storeGuard] },
    businessesController.cloneCatalog,
  )

  fastify.get(
    "/stores/:storeId/sales",
    { preHandler: [authGuard, storeGuard] },
    businessesController.storeSales,
  )

  fastify.get(
    "/stores/:storeId/sales/:saleId",
    { preHandler: [authGuard, storeGuard] },
    businessesController.storeSale,
  )

  fastify.get(
    "/reports/consolidated",
    { preHandler: [authGuard, storeGuard] },
    businessesController.consolidated,
  )
}
