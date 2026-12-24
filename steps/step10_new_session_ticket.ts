import { bytesToHex, randomBytes } from "@noble/hashes/utils.js"
import { handshake_message, number, with_length } from "../crypto/bytes.ts"
import type { Hex } from "../keys.ts"

const ONE_DAY = 86400

/**
 * 手順 10（server）　NewSessionTicket
 *
 * NewSessionTicket を作る。次回の握手を短くするためのチケットを渡すメッセージ。
 *
 * @returns NewSessionTicket（16進）
 */
export function step10_make_new_session_ticket(): Hex {
  const age_add = bytesToHex(randomBytes(4))
  const ticket = bytesToHex(randomBytes(32))
  return handshake_message("04",
    number(ONE_DAY, 4) + age_add + with_length("00", 1) + with_length(ticket, 2) + "0000")
}

/**
 * 手順 10（server）　NewSessionTicket
 *
 * NewSessionTicket の形が正しいか確かめる。
 *
 * @param heard - 相手から受け取った NewSessionTicket（16進）
 * @throws 形が違うとき
 */
export function step10_check_new_session_ticket(heard: Hex): void {
  if (!heard.startsWith("04")) throw new Error("NewSessionTicket の形が違います")
}
