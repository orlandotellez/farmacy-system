// Authentication guards: resolve the session store and role from the user's memberships, and expose
// the role and store checks the routes compose.

import type { FastifyReply, FastifyRequest } from "fastify"
import { UnauthorizedError, ForbiddenError } from "@/core/errors/AppError"
import { Role } from "../../domain/auth.types"
import { getUserIdFromBearerToken, getUserIdFromCookies } from "./auth.utils"
import { authRepository } from "../../infrastructure/auth.repository"
import { BusinessRepository } from "@/modules/businesses/infrastructure/businesses.drizzle.repository"
import { resolveSessionScope } from "@/modules/businesses/application/common/businesses.session"
import { StoreArchivedError } from "@/modules/businesses/domain/businesses.errors"

declare module "fastify" {
  interface FastifyRequest {
    userId?: string
    userRole?: Role
    storeId?: string
    storeName?: string
  }
}

export const authGuard = async (
  request: FastifyRequest,
  _reply: FastifyReply
) => {
  const fromCookies = getUserIdFromCookies(request)
  const fromBearer = getUserIdFromBearerToken(request)

  const { userId, storeId } = fromCookies.userId ? fromCookies : fromBearer

  if (!userId) {
    throw new UnauthorizedError("Authentication required")
  }

  if (storeId) {
    const claimedStore = await BusinessRepository.findStoreInfo(storeId, { includeArchived: true })
    if (claimedStore?.deleted_at) {
      throw new StoreArchivedError()
    }

    const access = await BusinessRepository.findStoreAccess(userId, storeId)
    if (access) {
      request.userId = userId
      request.userRole = access.role
      request.storeId = access.id
      request.storeName = access.name
      return
    }
  }

  const user = await authRepository.user.findById(userId)
  if (!user) {
    throw new UnauthorizedError("Authentication required")
  }

  const scope = await resolveSessionScope(BusinessRepository, user)
  if (!scope) {
    throw new ForbiddenError("Store context required")
  }

  request.userId = user.id
  request.userRole = scope.role
  request.storeId = scope.store.id
  request.storeName = scope.store.name
}

export const adminGuard = async (
  request: FastifyRequest,
  _reply: FastifyReply
) => {
  if (request.userRole !== "admin") {
    throw new ForbiddenError("Admin access required")
  }
}

export const storeGuard = async (
  request: FastifyRequest,
  _reply: FastifyReply
) => {
  if (!request.storeId) {
    throw new ForbiddenError("Store context required")
  }
}
