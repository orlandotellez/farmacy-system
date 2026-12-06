// Single shared lazy ioredis client used for realtime fan-out; nothing connects at import time.
import Redis from "ioredis"
import { env } from "./env"
import { logger } from "./logger"

let redisClient: Redis | null = null

export const getRedisUrl = (): string => env.REDIS_URL

export const getRedisClient = (): Redis | null => {
  if (redisClient) return redisClient

  try {
    redisClient = new Redis(getRedisUrl(), {
      maxRetriesPerRequest: 3,
      lazyConnect: true,
      connectionName: "farmacy-system",
      retryStrategy: (times) => {
        if (times > 5) {
          logger.error("Redis max retries reached")
          return null
        }
        return Math.min(times * 200, 2000)
      },
    })

    redisClient.connect().then(() => {
      logger.info("Redis connected successfully")
    }).catch((error) => {
      logger.error({ err: error }, "Redis connection failed")
    })

    let hasLoggedRedisError = false

    redisClient.on("ready", () => {
      hasLoggedRedisError = false
      logger.info("Redis ready")
    })

    redisClient.on("error", (error) => {
      if (!hasLoggedRedisError) {
        logger.error({ err: error }, "Redis connection error")
        hasLoggedRedisError = true
      }
    })

    redisClient.on("reconnecting", () => {
      logger.warn("Redis reconnecting...")
    })

    redisClient.on("close", () => {
      logger.warn("Redis connection closed")
    })

    return redisClient
  } catch (error) {
    logger.error({ err: error }, "Redis unavailable, continuing without realtime fan-out")
    return null
  }
}

export const closeRedis = async (): Promise<void> => {
  if (!redisClient) return
  const client = redisClient
  redisClient = null
  try {
    await client.quit()
  } catch {
    client.disconnect()
  }
  logger.info("Redis disconnected")
}
