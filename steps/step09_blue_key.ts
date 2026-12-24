import { derive_secret, make_key, master_secret } from "../crypto/derive.ts"
import type { Hex, KeyPair } from "../keys.ts"

/**
 * 手順 9（client、server）　blue_key
 *
 * blue_key を作る。
 *
 * client と server で同じ値になる。
 *
 * @param shared_key - 共通鍵（16進）
 * @param handshake_log - ClientHello から、server の Finished まで
 * @returns blue_key。NewSessionTicket と Application Data を暗号化する鍵
 */
export function step09_make_blue_key(shared_key: Hex, handshake_log: Hex[]): KeyPair {
  const secret = master_secret(shared_key)
  return {
    client: make_key("blue_key（client用）", derive_secret(secret, "c ap traffic", handshake_log)),
    server: make_key("blue_key（server用）", derive_secret(secret, "s ap traffic", handshake_log)),
  }
}
