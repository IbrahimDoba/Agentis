import type { BinaryNode, WASocket } from "@whiskeysockets/baileys"

type AckSocket = {
  ws: { on: (event: string, listener: (node: BinaryNode) => void) => unknown }
  sendMessageAck: WASocket["sendMessageAck"]
}

// WhatsApp now delivers contacts' status updates as a top-level <status> stanza.
// Baileys 7.0.0-rc13 has no handler for it, so it is never acked — and until it
// is, the server holds back every message queued behind it, then kills the
// stream ~50 minutes later ("Stream Errored (ack)", class=status). The session
// stays CONNECTED and deaf. Fixed upstream in 7.0.1 (WhiskeySockets/Baileys
// #2858); this ack is the stopgap until we upgrade, and must go when we do or
// the stanza gets acked twice.
export function attachStatusAck(sock: AckSocket, onError: (err: unknown) => void): void {
  sock.ws.on("CB:status", (node) => {
    sock.sendMessageAck(node).catch(onError)
  })
}
