// Ordered teardown: drops open SSE streams and Redis fan-out so app.close() never waits on a hijacked socket.
import { logger } from "../config/logger"
import { buildApp } from "@/app"
import { closeAllSseConnections, closeSseRedis } from "./sse"

export const setupGracefulShutdown = (app: Awaited<ReturnType<typeof buildApp>>) => {
  let shuttingDown = false

  const gracefulShutdown = async (signal: string) => {
    if (shuttingDown) return
    shuttingDown = true
    try {
      logger.info(`Received ${signal}, shutting down gracefully...`)

      closeAllSseConnections()
      await closeSseRedis()

      await app.close()

      logger.info("Server closed successfully")

      process.exit(0)
    } catch (error) {
      logger.error(error, "Error during shutdown")
      process.exit(1)
    }
  }

  process.on("SIGINT", () => gracefulShutdown("SIGINT"))
  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"))
}
