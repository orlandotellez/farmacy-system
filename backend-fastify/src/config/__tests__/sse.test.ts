import { describe, it, expect, beforeEach, vi, type Mock } from "vitest"
import type { ServerResponse } from "node:http"

const redisMock = vi.hoisted(() => {
  class FakeRedis {
    status = "ready"
    handlers: Record<string, Array<(...args: unknown[]) => void>> = {}
    connect = vi.fn(async (): Promise<string> => "OK")
    publish = vi.fn(async (_channel: string, _message: string): Promise<number> => 1)
    subscribe = vi.fn(async (_channel: string): Promise<number> => 1)
    quit = vi.fn(async (): Promise<string> => "OK")
    disconnect = vi.fn((): void => {})
    duplicate = vi.fn((): unknown => new FakeRedis())
    on = vi.fn((event: string, handler: (...args: unknown[]) => void): unknown => {
      this.handlers[event] = [...(this.handlers[event] ?? []), handler]
      return this
    })
    fire = (event: string, ...args: unknown[]): void => {
      for (const handler of this.handlers[event] ?? []) handler(...args)
    }
    constructor() {
      created.push(this)
    }
  }
  const created: unknown[] = []
  return { created, FakeRedis }
})

vi.mock("ioredis", () => ({ default: redisMock.FakeRedis }))

import {
  REDIS_CHANNEL,
  closeAllSseConnections,
  closeSseRedis,
  getSseSubscriberCount,
  sseEmit,
  subscribeClient,
  unsubscribeClient,
} from "../sse"

interface FakeClient {
  status: string
  publish: Mock
  subscribe: Mock
  quit: Mock
  disconnect: Mock
  fire: (event: string, ...args: unknown[]) => void
}

const clients = (): FakeClient[] => redisMock.created as FakeClient[]
const subscriberClient = (): FakeClient => {
  const subscriber = clients().find((client) => client.subscribe.mock.calls.length > 0)
  if (!subscriber) throw new Error("redis subscriber was never created")
  return subscriber
}

const createResponse = (options?: { destroyed?: boolean }) => {
  const writes: string[] = []
  const state = { destroyed: options?.destroyed ?? false, destroyCalls: 0 }
  const res = {
    get destroyed(): boolean {
      return state.destroyed
    },
    writableEnded: false,
    write(chunk: string): boolean {
      writes.push(chunk)
      return true
    },
    destroy(): void {
      state.destroyCalls += 1
      state.destroyed = true
    },
  }
  return { res: res as unknown as ServerResponse, writes, state }
}

describe("sse hub", () => {
  beforeEach(async () => {
    closeAllSseConnections()
    await closeSseRedis()
    redisMock.created.length = 0
  })

  it("writes the frame byte-for-byte", () => {
    const { res, writes } = createResponse()
    subscribeClient("store-a", res)

    sseEmit("store-a", "x", { a: 1 })

    expect(writes).toEqual([`event: x\ndata: {"a":1}\n\n`])
  })

  it("never delivers a store event to a client of another store", () => {
    const storeA = createResponse()
    const storeB = createResponse()
    subscribeClient("store-a", storeA.res)
    subscribeClient("store-b", storeB.res)

    sseEmit("store-a", "sale.created", { id: "sale-1" })

    expect(storeA.writes).toEqual([
      `event: sale.created\ndata: {"id":"sale-1"}\n\n`,
    ])
    expect(storeB.writes).toEqual([])
  })

  it("removes an unsubscribed client and deletes the empty registry entry", () => {
    const first = createResponse()
    const second = createResponse()
    subscribeClient("store-a", first.res)
    subscribeClient("store-a", second.res)

    unsubscribeClient("store-a", first.res)
    expect(getSseSubscriberCount("store-a")).toBe(1)

    unsubscribeClient("store-a", second.res)
    expect(getSseSubscriberCount("store-a")).toBe(0)

    sseEmit("store-a", "x", { a: 1 })
    expect(first.writes).toEqual([])
    expect(second.writes).toEqual([])
  })

  it("prunes a destroyed socket on write and keeps the healthy one", () => {
    const dead = createResponse({ destroyed: true })
    const alive = createResponse()
    subscribeClient("store-a", dead.res)
    subscribeClient("store-a", alive.res)

    sseEmit("store-a", "x", { a: 1 })

    expect(dead.writes).toEqual([])
    expect(alive.writes).toEqual([`event: x\ndata: {"a":1}\n\n`])
    expect(getSseSubscriberCount("store-a")).toBe(1)
  })

  it("sseEmit publishes to Redis and broadcasts locally", () => {
    const { res, writes } = createResponse()
    subscribeClient("store-a", res)

    const publisher = clients()[0]
    sseEmit("store-a", "medicine.updated", { id: "med-1" })

    expect(publisher.publish).toHaveBeenCalledTimes(1)
    const [channel, raw] = publisher.publish.mock.calls[0]
    expect(channel).toBe(REDIS_CHANNEL)
    const envelope = JSON.parse(raw)
    expect(envelope).toMatchObject({ storeId: "store-a", event: "medicine.updated", data: { id: "med-1" } })
    expect(typeof envelope.origin).toBe("string")
    expect(writes).toEqual([`event: medicine.updated\ndata: {"id":"med-1"}\n\n`])
  })

  it("does not deliver the event twice when Redis echoes it back to the same instance", () => {
    const { res, writes } = createResponse()
    subscribeClient("store-a", res)

    const publisher = clients()[0]
    sseEmit("store-a", "medicine.updated", { id: "med-1" })

    const [, raw] = publisher.publish.mock.calls[0]
    const envelope = JSON.parse(raw)
    const subscriber = subscriberClient()
    subscriber.fire("message", REDIS_CHANNEL, JSON.stringify(envelope))

    expect(writes).toEqual([`event: medicine.updated\ndata: {"id":"med-1"}\n\n`])
  })

  it("delivers an event published by another instance", () => {
    const { res, writes } = createResponse()
    subscribeClient("store-a", res)

    const subscriber = subscriberClient()
    subscriber.fire(
      "message",
      REDIS_CHANNEL,
      JSON.stringify({ storeId: "store-a", event: "sale.created", data: { id: "s-1" }, origin: "otra-instancia" }),
    )

    expect(writes).toEqual([`event: sale.created\ndata: {"id":"s-1"}\n\n`])
  })

  it("re-broadcasts a Redis message locally without publishing again", () => {
    const { res, writes } = createResponse()
    subscribeClient("store-a", res)

    const publisher = clients()[0]
    const subscriber = clients()[1]
    expect(publisher.publish).toHaveBeenCalledTimes(0)

    subscriber.fire(
      "message",
      REDIS_CHANNEL,
      JSON.stringify({ storeId: "store-a", event: "sale.created", data: { id: "sale-9" } }),
    )

    expect(writes).toEqual([`event: sale.created\ndata: {"id":"sale-9"}\n\n`])
    expect(publisher.publish).not.toHaveBeenCalled()
    expect(subscriber.publish).not.toHaveBeenCalled()
  })

  it("closeAllSseConnections destroys every socket and is idempotent", () => {
    const first = createResponse()
    const second = createResponse()
    subscribeClient("store-a", first.res)
    subscribeClient("store-b", second.res)

    closeAllSseConnections()

    expect(first.state.destroyCalls).toBe(1)
    expect(second.state.destroyCalls).toBe(1)
    expect(getSseSubscriberCount("store-a")).toBe(0)
    expect(getSseSubscriberCount("store-b")).toBe(0)
    expect(() => closeAllSseConnections()).not.toThrow()
  })

  it("closeSseRedis is idempotent and resolves when nothing was connected", async () => {
    await expect(closeSseRedis()).resolves.toBeUndefined()
    await expect(closeSseRedis()).resolves.toBeUndefined()
  })
})
