import { ed25519 } from "@noble/curves/ed25519.js"
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js"
import { handshake_message, with_length } from "../crypto/bytes.ts"
import { hash } from "../crypto/derive.ts"
import type { Hex } from "../keys.ts"

/**
 * 手順 6（server）　CertificateVerify
 *
 * CertificateVerify を作る。自分が本人だと署名で示すメッセージ。
 *
 * @param certificate_private_key - 自分の証明書の秘密鍵（16進）
 * @param handshake_log - ClientHello から、自分の Certificate まで
 * @returns CertificateVerify（16進）
 */
export function step06_make_certificate_verify(certificate_private_key: Hex, handshake_log: Hex[]): Hex {
  const signature = ed25519.sign(signed_content(handshake_log), hexToBytes(certificate_private_key))
  return handshake_message("0f", "0807" + with_length(bytesToHex(signature), 2))
}

/**
 * 手順 6（server）　CertificateVerify
 *
 * CertificateVerify の署名が、相手のものか確かめる。
 *
 * @param peer_certificate_public_key - 相手の証明書の公開鍵（16進）
 * @param heard - 相手から受け取った CertificateVerify（16進）
 * @param handshake_log - ClientHello から、相手の Certificate まで
 * @throws 署名が違うとき
 */
export function step06_check_certificate_verify(peer_certificate_public_key: Hex, heard: Hex, handshake_log: Hex[]): void {
  const signature = heard.slice(-128)
  const shaped = heard === handshake_message("0f", "0807" + with_length(signature, 2))
  if (!shaped || !ed25519.verify(hexToBytes(signature), signed_content(handshake_log), hexToBytes(peer_certificate_public_key))) {
    throw new Error("CertificateVerify の署名が違います。本人ではありません")
  }
}

/**
 * 署名の対象になるデータを組み立てる。
 *
 * @param handshake_log - ClientHello から、署名する人の Certificate まで
 * @returns 署名の対象になるデータ
 */
function signed_content(handshake_log: Hex[]): Uint8Array {
  return hexToBytes(
    "20".repeat(64) +
    bytesToHex(utf8ToBytes("TLS 1.3, server CertificateVerify")) +
    "00" +
    hash(handshake_log))
}
