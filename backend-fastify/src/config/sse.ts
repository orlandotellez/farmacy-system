// SSE hub: per-store client registry, Redis pub/sub fan-out across instances, heartbeats and ordered shutdown.
import { randomUUID } from "node:crypto"
import type { ServerResponse } from "node:http"
import type { FastifyReply, FastifyRequest } from "fastify"
import type Redis from "ioredis"
import { isOriginAllowed } from "./cors"
import { closeRedis, getRedisClient } from "./redis"
import { logger } from "./logger"

export const REDIS_CHANNEL = "farmacy:sse:v1"

interface SseEnvelope {
  storeId: string
  event: string
  data: unknown
  origin?: string
}

const INSTANCE_ID = randomUUID()

const clients = new Map<string, Set<ServerResponse>>()

let redisSubscriber: Redis | null = null

const publishToRedis = (storeId: string, event: string, data: unknown): void => {
  const client = getRedisClient()
  if (!client || client.status !== "ready") return
  const envelope: SseEnvelope = { storeId, event, data, origin: INSTANCE_ID }
  client
    .publish(REDIS_CHANNEL, JSON.stringify(envelope))
    .catch(() => { })
}

const broadcastLocal = (storeId: string, event: string, data: unknown): void => {
  const set = clients.get(storeId)
  if (!set || set.size === 0) return

  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  for (const res of set) {
    if (res.destroyed || res.writableEnded) {
      set.delete(res)
      continue
    }
    res.write(payload)
  }
  if (set.size === 0) clients.delete(storeId)
}

export const subscribeClient = (storeId: string, res: ServerResponse): void => {
  ensureRedisSubscriber()
  let set = clients.get(storeId)
  if (!set) {
    set = new Set<ServerResponse>()
    clients.set(storeId, set)
  }
  set.add(res)
}

export const unsubscribeClient = (storeId: string, res: ServerResponse): void => {
  const set = clients.get(storeId)
  if (!set) return
  set.delete(res)
  if (set.size === 0) clients.delete(storeId)
}

export const getSseSubscriberCount = (storeId: string): number =>
  clients.get(storeId)?.size ?? 0

export const sseEmit = (storeId: string, event: string, data: unknown): void => {
  publishToRedis(storeId, event, data)
  broadcastLocal(storeId, event, data)
}

export const ensureRedisSubscriber = (): void => {
  if (redisSubscriber) return
  const client = getRedisClient()
  if (!client) return
  try {
    const subscriber = client.duplicate()
    redisSubscriber = subscriber
    subscriber.on("error", () => { })
    subscriber.subscribe(REDIS_CHANNEL).catch(() => { })
    subscriber.on("message", (_channel: string, message: string) => {
      try {
        const { storeId, event, data, origin } = JSON.parse(message) as SseEnvelope
        if (origin === INSTANCE_ID) return
        broadcastLocal(storeId, event, data)
      } catch {
        return
      }
    })
  } catch (err) {
    redisSubscriber = null
    logger.error({ err }, "Redis SSE subscriber unavailable")
  }
}

export const closeAllSseConnections = (): void => {
  for (const [, set] of clients) {
    for (const res of set) {
      try {
        res.destroy()
      } catch { }
    }
    set.clear()
  }
  clients.clear()
}

export const closeSseRedis = async (): Promise<void> => {
  if (redisSubscriber) {
    const subscriber = redisSubscriber
    redisSubscriber = null
    try {
      await subscriber.quit()
    } catch {
      subscriber.disconnect()
    }
  }
  await closeRedis()
}

export const handleSseConnection = (
  request: FastifyRequest,
  reply: FastifyReply,
  storeId?: string,
): void => {
  const resolvedStoreId = storeId ?? request.storeId ?? null
  const origin = request.headers.origin
  const raw = reply.raw

  reply.hijack()
  raw.setHeader("Content-Type", "text/event-stream")
  raw.setHeader("Cache-Control", "no-cache")
  raw.setHeader("Connection", "keep-alive")
  raw.setHeader("X-Accel-Buffering", "no")
  if (origin && isOriginAllowed(origin)) {
    raw.setHeader("Access-Control-Allow-Origin", origin)
    raw.setHeader("Access-Control-Allow-Credentials", "true")
    raw.setHeader("Vary", "Origin")
  }
  raw.on("error", () => { })
  raw.flushHeaders()
  raw.write(": connected\n\n")

  if (resolvedStoreId) subscribeClient(resolvedStoreId, raw)

  const heartbeat = setInterval(() => {
    if (raw.destroyed || raw.writableEnded) {
      clearInterval(heartbeat)
      return
    }
    raw.write(": ping\n\n")
  }, 25_000)

  request.raw.on("close", () => {
    clearInterval(heartbeat)
    if (resolvedStoreId) unsubscribeClient(resolvedStoreId, raw)
  })
}
