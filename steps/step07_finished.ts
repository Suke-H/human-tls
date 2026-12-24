import { hmac } from "@noble/hashes/hmac.js"
import { sha256 } from "@noble/hashes/sha2.js"
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js"
import { handshake_message } from "../crypto/bytes.ts"
import { expand_label, hash } from "../crypto/derive.ts"
import type { Hex, Key } from "../keys.ts"

/**
 * 手順 7（server）、手順 9（client）　Finished
 *
 * Finished を作る。握手の途中で改ざんがなかったと示すメッセージ。
 *
 * @param key - 送る人の green_key
 * @param handshake_log - 送り合ったメッセージ。server は CertificateVerify まで、client は server の Finished まで
 * @returns Finished（16進）
 */
export function step07_make_finished(key: Key, handshake_log: Hex[]): Hex {
  const finished_key = expand_label(key.secret, "finished", "", 32)
  const verify_data = hmac(sha256, hexToBytes(finished_key), hexToBytes(hash(handshake_log)))
  return handshake_message("14", bytesToHex(verify_data))
}

/**
 * 手順 7（server）、手順 9（client）　Finished
 *
 * Finished が正しいか確かめる。
 *
 * @param key - 送った人の green_key
 * @param heard - 相手から受け取った Finished（16進）
 * @param handshake_log - 送り合ったメッセージ。server は CertificateVerify まで、client は server の Finished まで
 * @throws 改ざんされているとき
 */
export function step07_check_finished(key: Key, heard: Hex, handshake_log: Hex[]): void {
  if (heard !== step07_make_finished(key, handshake_log)) {
    throw new Error("Finished が違います。途中で値がすり替わっています")
  }
}
