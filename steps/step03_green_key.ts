import { x25519 } from "@noble/curves/ed25519.js"
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js"
import { derive_secret, handshake_secret, make_key } from "../crypto/derive.ts"
import type { Hex, KeyPair } from "../keys.ts"

/**
 * 手順 3（client、server）　green_key
 *
 * 共通鍵と green_key を作る。
 *
 * どちらも、client と server で同じ値になる。
 *
 * @param private_key - 自分の秘密鍵（16進）
 * @param peer_public_key - 相手の公開鍵（16進）
 * @param handshake_log - ClientHello、ServerHello
 * @returns
 * - `shared_key`: 共通鍵（16進）
 * - `green_key`: EncryptedExtensions から client の Finished までを暗号化する鍵
 */
export function step03_make_green_key(private_key: Hex, peer_public_key: Hex, handshake_log: Hex[]) {
  const shared_key = bytesToHex(
    x25519.getSharedSecret(hexToBytes(private_key), hexToBytes(peer_public_key)))
  const secret = handshake_secret(shared_key)
  const green_key: KeyPair = {
    client: make_key("green_key（client用）", derive_secret(secret, "c hs traffic", handshake_log)),
    server: make_key("green_key（server用）", derive_secret(secret, "s hs traffic", handshake_log)),
  }
  return { shared_key, green_key }
}
