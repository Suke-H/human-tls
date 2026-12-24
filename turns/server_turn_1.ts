import { lock, unlock } from "../crypto/lock.ts"
import { confirm, send, show, show_key_pair, show_result, wait, wait_for_button, wait_for_check, wait_for_keys_button } from "../screen/chat.ts"
import { handshake_log, my_keys, role } from "../state.ts"
import { step02_check_server_hello, step02_make_server_hello, step02_make_keys } from "../steps/step02_server_hello.ts"
import { step03_make_green_key } from "../steps/step03_green_key.ts"
import { step04_check_encrypted_extensions, step04_make_encrypted_extensions } from "../steps/step04_encrypted_extensions.ts"
import { step05_check_certificate, step05_make_certificate, step05_make_keys } from "../steps/step05_certificate.ts"
import { step06_check_certificate_verify, step06_make_certificate_verify } from "../steps/step06_certificate_verify.ts"
import { step07_check_finished, step07_make_finished } from "../steps/step07_finished.ts"
import { step08_make_blue_key } from "../steps/step08_blue_key.ts"

/** server が ServerHello から Finished までを送る。 */
export async function server_turn_1(): Promise<void> {
  if (role === "server") await server_sends()
  else await client_waits()
}

/** ServerHello から Finished までを作って送る。 */
async function server_sends(): Promise<void> {
  // 手順 2　ServerHello
  // 秘密鍵と公開鍵を作り、公開鍵を client に渡す。2人で同じ共通鍵を作るため
  await wait_for_keys_button(2, "ServerHello")
  const { private_key, public_key } = step02_make_keys()
  my_keys.save({ private_key })
  await show({ "server の秘密鍵。相手に送らない": private_key, "server の公開鍵": public_key })
  await wait_for_button(2, "ServerHello")
  const server_hello = step02_make_server_hello(public_key)
  await send(server_hello)
  handshake_log.push(server_hello)

  // 手順 3　green_key
  // 自分の秘密鍵と相手の公開鍵から共通鍵を作り、共通鍵から green_key を作る。この後の握手を暗号化するため
  await wait_for_button(3, "green_key")
  const { shared_key, green_key } = step03_make_green_key(private_key, my_keys.read("peer_public_key"), handshake_log)
  my_keys.save({ shared_key, green_key })
  await show_key_pair(green_key)

  // 手順 4　EncryptedExtensions
  // ClientHello で提案された設定に返事をする。証明書を送り合う形式を、2人でそろえるため
  await wait_for_button(4, "EncryptedExtensions")
  const encrypted_extensions = step04_make_encrypted_extensions()
  await send(lock(green_key.server, encrypted_extensions))
  handshake_log.push(encrypted_extensions)

  // 手順 5　Certificate
  // 自分の証明書の公開鍵を client に渡す。次の署名を確かめてもらうため
  await wait_for_keys_button(5, "Certificate")
  const { certificate_private_key, certificate_public_key } = step05_make_keys()
  await show({ "自分の証明書の秘密鍵。相手に送らない": certificate_private_key, "自分の証明書の公開鍵": certificate_public_key })
  await wait_for_button(5, "Certificate")
  const certificate = step05_make_certificate(certificate_public_key)
  await send(lock(green_key.server, certificate))
  handshake_log.push(certificate)

  // 手順 6　CertificateVerify
  // ここまでの握手に、証明書の秘密鍵で署名する。証明書が本当に自分のものだと示すため
  await wait_for_button(6, "CertificateVerify")
  const certificate_verify = step06_make_certificate_verify(certificate_private_key, handshake_log)
  await send(lock(green_key.server, certificate_verify))
  handshake_log.push(certificate_verify)

  // 手順 7　Finished
  // ここまでの握手から計算した値を渡す。握手が途中で書き換えられていないと示すため
  await wait_for_button(7, "Finished")
  const finished = step07_make_finished(green_key.server, handshake_log)
  await send(lock(green_key.server, finished))
  handshake_log.push(finished)

  // 手順 8　blue_key
  // 共通鍵と、ここまでの握手から blue_key を作る。会話を暗号化するため
  await wait_for_button(8, "blue_key")
  const blue_key = step08_make_blue_key(shared_key, handshake_log)
  my_keys.save({ blue_key })
  await show_key_pair(blue_key)
}

/** ServerHello から Finished までを待つ。 */
async function client_waits(): Promise<void> {
  const received = await wait([
    { step: 2, name: "ServerHello" },
    { step: 3, name: "green_key", not_sent: true },
    { step: 4, name: "EncryptedExtensions" },
    { step: 5, name: "Certificate" },
    { step: 6, name: "CertificateVerify" },
    { step: 7, name: "Finished" },
    { step: 8, name: "blue_key", not_sent: true },
  ])

  // 手順 2　ServerHello
  // server の公開鍵を受け取る。2人で同じ共通鍵を作るため
  await wait_for_check(2, "ServerHello", received.ServerHello)
  const server_hello = received.ServerHello
  const { public_key } = step02_check_server_hello(server_hello)
  my_keys.save({ peer_public_key: public_key })
  await show_result(2, { "server の公開鍵": public_key })
  handshake_log.push(server_hello)

  // 手順 3　green_key
  // 自分の秘密鍵と相手の公開鍵から共通鍵を作り、共通鍵から green_key を作る。この後の握手を暗号化するため
  await wait_for_button(3, "green_key")
  const { shared_key, green_key } = step03_make_green_key(my_keys.read("private_key"), public_key, handshake_log)
  my_keys.save({ shared_key, green_key })
  await show_key_pair(green_key)

  // 手順 4　EncryptedExtensions
  // ClientHello で提案した設定への返事を確かめる。証明書を送り合う形式を、2人でそろえるため
  await wait_for_check(4, "EncryptedExtensions", received.EncryptedExtensions)
  const encrypted_extensions = unlock(green_key.server, received.EncryptedExtensions)
  step04_check_encrypted_extensions(encrypted_extensions)
  await show_result(4)
  handshake_log.push(encrypted_extensions)

  // 手順 5　Certificate
  // server の証明書の公開鍵を受け取り、server の画面と同じか人が確かめる。次の署名を確かめるため
  await wait_for_check(5, "Certificate", received.Certificate)
  const certificate = unlock(green_key.server, received.Certificate)
  const { peer_certificate_public_key } = step05_check_certificate(certificate)
  await show_result(5)
  await confirm("server の「自分の証明書の公開鍵」と確認してください。", peer_certificate_public_key)
  handshake_log.push(certificate)

  // 手順 6　CertificateVerify
  // server の署名を、証明書の公開鍵で確かめる。証明書が本当に server のものだと分かる
  await wait_for_check(6, "CertificateVerify", received.CertificateVerify)
  const certificate_verify = unlock(green_key.server, received.CertificateVerify)
  step06_check_certificate_verify(peer_certificate_public_key, certificate_verify, handshake_log)
  await show_result(6)
  handshake_log.push(certificate_verify)

  // 手順 7　Finished
  // 届いた値が、自分の握手の記録から計算した値と同じか確かめる。握手が途中で書き換えられていないと分かる
  await wait_for_check(7, "Finished", received.Finished)
  const finished = unlock(green_key.server, received.Finished)
  step07_check_finished(green_key.server, finished, handshake_log)
  await show_result(7)
  handshake_log.push(finished)

  // 手順 8　blue_key
  // 共通鍵と、ここまでの握手から blue_key を作る。会話を暗号化するため
  await wait_for_button(8, "blue_key")
  const blue_key = step08_make_blue_key(shared_key, handshake_log)
  my_keys.save({ blue_key })
  await show_key_pair(blue_key)
}
