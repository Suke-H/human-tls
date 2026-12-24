import { Keys, type Hex } from "./keys.ts"

export type Role = "client" | "server"

/** 会話の1つの発言。 */
export type Talk = { who: Role; text: string }

/** 自分の役割。URLの `?role=` で決まる。 */
export const role: Role =
  new URLSearchParams(location.search).get("role") === "server" ? "server" : "client"

/** 自分の鍵。 */
export const my_keys = new Keys()

/** 握手で送り合ったメッセージ（暗号化する前の16進）。client と server で同じになる。 */
export const handshake_log: Hex[] = []

/** 会話の履歴。 */
export const talk_log: Talk[] = []
