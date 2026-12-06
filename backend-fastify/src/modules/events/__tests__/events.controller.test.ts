import { describe, it, expect, beforeEach, vi } from "vitest"
import type { FastifyReply, FastifyRequest } from "fastify"

const handleSseConnection = vi.hoisted(() => vi.fn())

vi.mock("@/config/sse", () => ({ handleSseConnection }))

import { eventsController } from "../presentation/events.controller"

describe("events controller", () => {
  beforeEach(() => {
    handleSseConnection.mockClear()
  })

  it("stream delegates the request and reply to handleSseConnection exactly once", async () => {
    const request = { headers: { accept: "text/event-stream" } } as unknown as FastifyRequest
    const reply = { raw: {} } as unknown as FastifyReply

    await eventsController.stream(request, reply)

    expect(handleSseConnection).toHaveBeenCalledTimes(1)
    expect(handleSseConnection).toHaveBeenCalledWith(request, reply)
  })
})
