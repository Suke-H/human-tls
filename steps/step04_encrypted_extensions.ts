import { handshake_message, with_length } from "../crypto/bytes.ts"
import type { Hex } from "../keys.ts"

/**
 * 手順 4（server）　EncryptedExtensions
 *
 * EncryptedExtensions を作る。証明書の形式を client に伝えるメッセージ。
 *
 * @returns EncryptedExtensions（16進）
 */
export function step04_make_encrypted_extensions(): Hex {
  const extensions =
    "0013" + with_length("02", 2) +   // client_certificate_type
    "0014" + with_length("02", 2)     // server_certificate_type
  return handshake_message("08", with_length(extensions, 2))
}

/**
 * 手順 4（server）　EncryptedExtensions
 *
 * EncryptedExtensions の形が正しいか確かめる。
 *
 * @param heard - 相手から受け取った EncryptedExtensions（16進）
 * @throws 形が違うとき
 */
export function step04_check_encrypted_extensions(heard: Hex): void {
  if (heard !== step04_make_encrypted_extensions()) throw new Error("EncryptedExtensions の形が違います")
}
