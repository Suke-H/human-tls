import { handshake_message, with_length } from "../crypto/bytes.ts"
import type { Hex } from "../keys.ts"

/**
 * 手順 5（server）　CertificateRequest
 *
 * CertificateRequest を作る。client に証明書を求めるメッセージ。
 *
 * @returns CertificateRequest（16進）
 */
export function step05_make_certificate_request(): Hex {
  const extensions = "000d" + with_length("00020807", 2)   // signature_algorithms
  return handshake_message("0d", "00" + with_length(extensions, 2))
}

/**
 * 手順 5（server）　CertificateRequest
 *
 * CertificateRequest の形が正しいか確かめる。
 *
 * @param heard - 相手から受け取った CertificateRequest（16進）
 * @throws 形が違うとき
 */
export function step05_check_certificate_request(heard: Hex): void {
  if (heard !== step05_make_certificate_request()) throw new Error("CertificateRequest の形が違います")
}
