import { describe, expect, it, vi } from "vitest"
import { buildAckStanza, type BinaryNode } from "@whiskeysockets/baileys"
import { attachStatusAck } from "./status-ack.js"

const statusNode: BinaryNode = {
  tag: "status",
  attrs: { id: "3AC8C629", from: "status@broadcast", participant: "100000000000000@lid", type: "media", t: "1" },
  content: [],
}

function fakeSocket(sendMessageAck = vi.fn(async () => {})) {
  const listeners = new Map<string, (node: BinaryNode) => void>()
  const sock = { ws: { on: (event: string, l: (node: BinaryNode) => void) => listeners.set(event, l) }, sendMessageAck }
  return { sock, listeners, sendMessageAck }
}

describe("attachStatusAck", () => {
  it("acks a top-level status stanza", () => {
    const { sock, listeners, sendMessageAck } = fakeSocket()
    attachStatusAck(sock, () => {})
    listeners.get("CB:status")!(statusNode)
    expect(sendMessageAck).toHaveBeenCalledWith(statusNode)
  })

  it("reports a failed ack instead of throwing into the socket", async () => {
    const boom = new Error("socket closed")
    const { sock, listeners } = fakeSocket(vi.fn(async () => { throw boom }))
    const onError = vi.fn()
    attachStatusAck(sock, onError)
    listeners.get("CB:status")!(statusNode)
    await Promise.resolve()
    await Promise.resolve()
    expect(onError).toHaveBeenCalledWith(boom)
  })

  // The server names the ack it was waiting for in the stream error:
  // class=status plus the stanza's own id and type. Pin that shape.
  it("builds the ack the server waits for", () => {
    expect(buildAckStanza(statusNode, undefined, "2348000000000:4@s.whatsapp.net").attrs).toEqual({
      id: "3AC8C629",
      to: "status@broadcast",
      class: "status",
      participant: "100000000000000@lid",
      type: "media",
    })
  })
})
