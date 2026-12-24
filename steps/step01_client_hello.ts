import { x25519 } from "@noble/curves/ed25519.js"
import { bytesToHex, randomBytes } from "@noble/hashes/utils.js"
import { handshake_message, with_length } from "../crypto/bytes.ts"
import type { Hex } from "../keys.ts"

/**
 * 手順 1（client）　ClientHello
 *
 * 秘密鍵と、ClientHello を作る。
 *
 * @returns
 * - `client_hello`: ClientHello（16進）。相手に送る
 * - `private_key`: 自分の秘密鍵（16進）。相手に送らない
 */
export function step01_make_client_hello() {
  const random = bytesToHex(randomBytes(32))
  const pair = x25519.keygen()
  const private_key = bytesToHex(pair.secretKey)
  const public_key = bytesToHex(pair.publicKey)
  return { client_hello: client_hello(random, public_key), private_key }
}

/**
 * 手順 1（client）　ClientHello
 *
 * ClientHello の形が正しいか確かめて、公開鍵を取り出す。
 *
 * @param heard - 相手から受け取った ClientHello（16進）
 * @returns
 * - `public_key`: client の公開鍵（16進）
 * @throws 形が違うとき
 */
export function step01_check_client_hello(heard: Hex) {
  const random = heard.slice(12, 76)
  const public_key = heard.slice(-64)
  if (heard !== client_hello(random, public_key)) throw new Error("ClientHello の形が違います")
  return { public_key }
}

/**
 * ClientHello を組み立てる。
 *
 * @param random - 乱数（32バイト、16進）
 * @param public_key - client の公開鍵（16進）
 * @returns ClientHello（16進）
 */
function client_hello(random: Hex, public_key: Hex): Hex {
  const extensions =
    "002b" + with_length("020304", 2) +          // supported_versions: TLS 1.3
    "000a" + with_length("0002001d", 2) +        // supported_groups: X25519
    "000d" + with_length("00020807", 2) +        // signature_algorithms: Ed25519
    "0013" + with_length("0102", 2) +            // client_certificate_type: 公開鍵だけ
    "0014" + with_length("0102", 2) +            // server_certificate_type: 公開鍵だけ
    "002d" + with_length("0101", 2) +            // psk_key_exchange_modes
    "0033" + with_length(with_length("001d" + with_length(public_key, 2), 2), 2)   // key_share
  return handshake_message("01",
    "0303" +
    random +
    "00" +          // session_id: なし
    "00021301" +    // TLS_AES_128_GCM_SHA256
    "0100" +        // 圧縮なし
    with_length(extensions, 2))
}
