import { x25519 } from "@noble/curves/ed25519.js"
import { bytesToHex, randomBytes } from "@noble/hashes/utils.js"
import { handshake_message, with_length } from "../crypto/bytes.ts"
import type { Hex } from "../keys.ts"

/**
 * 手順 2（server）　ServerHello
 *
 * 秘密鍵と公開鍵を作る。
 *
 * @returns
 * - `private_key`: 自分の秘密鍵（16進）。相手に送らない
 * - `public_key`: 自分の公開鍵（16進）
 */
export function step02_make_keys() {
  const pair = x25519.keygen()
  return { private_key: bytesToHex(pair.secretKey), public_key: bytesToHex(pair.publicKey) }
}

/**
 * 手順 2（server）　ServerHello
 *
 * ServerHello を作る。
 *
 * @param public_key - 自分の公開鍵（16進）
 * @returns ServerHello（16進）。相手に送る
 */
export function step02_make_server_hello(public_key: Hex): Hex {
  return server_hello(bytesToHex(randomBytes(32)), public_key)
}

/**
 * 手順 2（server）　ServerHello
 *
 * ServerHello の形が正しいか確かめて、公開鍵を取り出す。
 *
 * @param heard - 相手から受け取った ServerHello（16進）
 * @returns
 * - `public_key`: server の公開鍵（16進）
 * @throws 形が違うとき
 */
export function step02_check_server_hello(heard: Hex) {
  const random = heard.slice(12, 76)
  const public_key = heard.slice(-64)
  if (heard !== server_hello(random, public_key)) throw new Error("ServerHello の形が違います")
  return { public_key }
}

/**
 * ServerHello を組み立てる。
 *
 * @param random - 乱数（32バイト、16進）
 * @param public_key - server の公開鍵（16進）
 * @returns ServerHello（16進）
 */
function server_hello(random: Hex, public_key: Hex): Hex {
  const extensions =
    "002b" + with_length("0304", 2) +                              // supported_versions: TLS 1.3
    "0033" + with_length("001d" + with_length(public_key, 2), 2)   // key_share
  return handshake_message("02",
    "0303" +
    random +
    "00" +      // session_id: なし
    "1301" +    // TLS_AES_128_GCM_SHA256
    "00" +      // 圧縮なし
    with_length(extensions, 2))
}
