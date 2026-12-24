import { ed25519 } from "@noble/curves/ed25519.js"
import { bytesToHex } from "@noble/hashes/utils.js"
import { handshake_message, with_length } from "../crypto/bytes.ts"
import type { Hex } from "../keys.ts"

const ED25519_PUBLIC_KEY = "302a300506032b6570032100"

/**
 * 手順 6（server）、手順 10（client）　Certificate
 *
 * 証明書の鍵と、Certificate を作る。Certificate は、証明書の公開鍵を相手に伝えるメッセージ。
 *
 * @returns
 * - `certificate`: Certificate（16進）。相手に送る
 * - `certificate_public_key`: 自分の証明書の公開鍵（16進）。Certificate に入っている
 * - `certificate_private_key`: 自分の証明書の秘密鍵（16進）。相手に送らない
 */
export function step06_make_certificate() {
  const pair = ed25519.keygen()
  const certificate_public_key = bytesToHex(pair.publicKey)
  const certificate_private_key = bytesToHex(pair.secretKey)
  return { certificate: certificate(certificate_public_key), certificate_public_key, certificate_private_key }
}

/**
 * 手順 6（server）、手順 10（client）　Certificate
 *
 * Certificate の形が正しいか確かめて、公開鍵を取り出す。
 *
 * @param heard - 相手から受け取った Certificate（16進）
 * @returns
 * - `peer_certificate_public_key`: 相手の証明書の公開鍵（16進）
 * @throws 形が違うとき
 */
export function step06_check_certificate(heard: Hex) {
  const peer_certificate_public_key = heard.slice(-68, -4)
  if (heard !== certificate(peer_certificate_public_key)) throw new Error("Certificate の形が違います")
  return { peer_certificate_public_key }
}

/**
 * Certificate を組み立てる。
 *
 * @param certificate_public_key - 証明書の公開鍵（16進）
 * @returns Certificate（16進）
 */
function certificate(certificate_public_key: Hex): Hex {
  const entry = with_length(ED25519_PUBLIC_KEY + certificate_public_key, 3) + "0000"
  return handshake_message("0b", "00" + with_length(entry, 3))
}
