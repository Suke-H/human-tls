import { lock, unlock } from "../crypto/lock.ts"
import { confirm, send, show, show_key_pair, show_result, wait, wait_for_button, wait_for_check } from "../screen/chat.ts"
import { handshake_log, my_keys, role } from "../state.ts"
import { step02_check_server_hello, step02_make_server_hello } from "../steps/step02_server_hello.ts"
import { step03_make_green_key } from "../steps/step03_green_key.ts"
import { step04_check_encrypted_extensions, step04_make_encrypted_extensions } from "../steps/step04_encrypted_extensions.ts"
import { step05_check_certificate_request, step05_make_certificate_request } from "../steps/step05_certificate_request.ts"
import { step06_check_certificate, step06_make_certificate } from "../steps/step06_certificate.ts"
import { step07_check_certificate_verify, step07_make_certificate_verify } from "../steps/step07_certificate_verify.ts"
import { step08_check_finished, step08_make_finished } from "../steps/step08_finished.ts"
import { step09_make_blue_key } from "../steps/step09_blue_key.ts"

/** server が ServerHello から Finished までを送る。 */
export async function server_turn_1(): Promise<void> {
  if (role === "server") await server_sends()
  else await client_waits()
}

/** ServerHello から Finished までを作って送る。 */
async function server_sends(): Promise<void> {
  // 手順 2　ServerHello
  // 秘密鍵と公開鍵を作り、公開鍵を client に渡す。2人で同じ共通鍵を作るため
  await wait_for_button(2, "ServerHello")
  const { server_hello, private_key } = step02_make_server_hello()
  my_keys.save({ private_key })
  await show("自分の秘密鍵。相手に送らない", { private_key })
  await send(2, "ServerHello", server_hello)
  handshake_log.push(server_hello)

  // 手順 3　green_key
  // 自分の秘密鍵と相手の公開鍵から共通鍵を作り、共通鍵から green_key を作る。この後の握手を暗号化するため
  await wait_for_button(3, "green_key")
  const { shared_key, green_key } = step03_make_green_key(private_key, my_keys.read("peer_public_key"), handshake_log)
  my_keys.save({ shared_key, green_key })
  await show("共通鍵。自分の秘密鍵と、相手の公開鍵から作った", { shared_key })
  await show_key_pair(3, "green_key", green_key)

  // 手順 4　EncryptedExtensions
  // ClientHello で提案された設定に返事をする。証明書を送り合う形式を、2人でそろえるため
  await wait_for_button(4, "EncryptedExtensions")
  const encrypted_extensions = step04_make_encrypted_extensions()
  await send(4, "EncryptedExtensions", lock(green_key.server, encrypted_extensions), green_key.server)
  handshake_log.push(encrypted_extensions)

  // 手順 5　CertificateRequest
  // client に証明書を求める。client が本人か確かめるため
  await wait_for_button(5, "CertificateRequest")
  const certificate_request = step05_make_certificate_request()
  await send(5, "CertificateRequest", lock(green_key.server, certificate_request), green_key.server)
  handshake_log.push(certificate_request)

  // 手順 6　Certificate
  // 自分の証明書の公開鍵を client に渡す。次の署名を確かめてもらうため
  await wait_for_button(6, "Certificate")
  const { certificate, certificate_public_key, certificate_private_key } = step06_make_certificate()
  await show("自分の証明書の秘密鍵。相手に送らない", { certificate_private_key })
  await show("自分の証明書の公開鍵。Certificate に入れる", { certificate_public_key })
  await send(6, "Certificate", lock(green_key.server, certificate), green_key.server)
  handshake_log.push(certificate)

  // 手順 7　CertificateVerify
  // ここまでの握手に、証明書の秘密鍵で署名する。証明書が本当に自分のものだと示すため
  await wait_for_button(7, "CertificateVerify")
  const certificate_verify = step07_make_certificate_verify("server", certificate_private_key, handshake_log)
  await send(7, "CertificateVerify", lock(green_key.server, certificate_verify), green_key.server)
  handshake_log.push(certificate_verify)

  // 手順 8　Finished
  // ここまでの握手から計算した値を渡す。握手が途中で書き換えられていないと示すため
  await wait_for_button(8, "Finished")
  const finished = step08_make_finished(green_key.server, handshake_log)
  await send(8, "Finished", lock(green_key.server, finished), green_key.server)
  handshake_log.push(finished)

  // 手順 9　blue_key
  // 共通鍵と、ここまでの握手から blue_key を作る。会話を暗号化するため
  await wait_for_button(9, "blue_key")
  const blue_key = step09_make_blue_key(shared_key, handshake_log)
  my_keys.save({ blue_key })
  await show_key_pair(9, "blue_key", blue_key)
}

/** ServerHello から Finished までを待つ。 */
async function client_waits(): Promise<void> {
  const received = await wait([
    { step: 2, name: "ServerHello" },
    { step: 3, name: "green_key", not_sent: true },
    { step: 4, name: "EncryptedExtensions" },
    { step: 5, name: "CertificateRequest" },
    { step: 6, name: "Certificate" },
    { step: 7, name: "CertificateVerify" },
    { step: 8, name: "Finished" },
    { step: 9, name: "blue_key", not_sent: true },
  ])

  // 手順 2　ServerHello
  // server の公開鍵を受け取る。2人で同じ共通鍵を作るため
  await wait_for_check(2, "ServerHello", received.ServerHello)
  const server_hello = received.ServerHello
  const { public_key } = step02_check_server_hello(server_hello)
  my_keys.save({ peer_public_key: public_key })
  await show_result(2, "ServerHello", { "相手の公開鍵": public_key })
  handshake_log.push(server_hello)

  // 手順 3　green_key
  // 自分の秘密鍵と相手の公開鍵から共通鍵を作り、共通鍵から green_key を作る。この後の握手を暗号化するため
  await wait_for_button(3, "green_key")
  const { shared_key, green_key } = step03_make_green_key(my_keys.read("private_key"), public_key, handshake_log)
  my_keys.save({ shared_key, green_key })
  await show("共通鍵。自分の秘密鍵と、相手の公開鍵から作った", { shared_key })
  await show_key_pair(3, "green_key", green_key)

  // 手順 4　EncryptedExtensions
  // ClientHello で提案した設定への返事を確かめる。証明書を送り合う形式を、2人でそろえるため
  await wait_for_check(4, "EncryptedExtensions", received.EncryptedExtensions, green_key.server)
  const encrypted_extensions = unlock(green_key.server, received.EncryptedExtensions)
  step04_check_encrypted_extensions(encrypted_extensions)
  await show_result(4, "EncryptedExtensions", { "元に戻した EncryptedExtensions": encrypted_extensions })
  handshake_log.push(encrypted_extensions)

  // 手順 5　CertificateRequest
  // server が証明書を求めていると確かめる。手順 10 で自分の証明書を渡すため
  await wait_for_check(5, "CertificateRequest", received.CertificateRequest, green_key.server)
  const certificate_request = unlock(green_key.server, received.CertificateRequest)
  step05_check_certificate_request(certificate_request)
  await show_result(5, "CertificateRequest", { "元に戻した CertificateRequest": certificate_request })
  handshake_log.push(certificate_request)

  // 手順 6　Certificate
  // server の証明書の公開鍵を受け取り、server の画面と同じか人が確かめる。次の署名を確かめるため
  await wait_for_check(6, "Certificate", received.Certificate, green_key.server)
  const certificate = unlock(green_key.server, received.Certificate)
  const { peer_certificate_public_key } = step06_check_certificate(certificate)
  await show_result(6, "Certificate", { "元に戻した Certificate": certificate })
  await confirm("手順 6 の Certificate に入っていた、server の証明書の公開鍵です。別の人の証明書とすり替わっていないか確かめるため、server に電話などで読み上げてもらってください。server の画面の「自分の証明書の公開鍵」と同じですか？", peer_certificate_public_key)
  handshake_log.push(certificate)

  // 手順 7　CertificateVerify
  // server の署名を、証明書の公開鍵で確かめる。証明書が本当に server のものだと分かる
  await wait_for_check(7, "CertificateVerify", received.CertificateVerify, green_key.server)
  const certificate_verify = unlock(green_key.server, received.CertificateVerify)
  step07_check_certificate_verify("server", peer_certificate_public_key, certificate_verify, handshake_log)
  await show_result(7, "CertificateVerify", { "元に戻した CertificateVerify": certificate_verify })
  handshake_log.push(certificate_verify)

  // 手順 8　Finished
  // 届いた値が、自分の握手の記録から計算した値と同じか確かめる。握手が途中で書き換えられていないと分かる
  await wait_for_check(8, "Finished", received.Finished, green_key.server)
  const finished = unlock(green_key.server, received.Finished)
  step08_check_finished(green_key.server, finished, handshake_log)
  await show_result(8, "Finished", { "元に戻した Finished": finished })
  handshake_log.push(finished)

  // 手順 9　blue_key
  // 共通鍵と、ここまでの握手から blue_key を作る。会話を暗号化するため
  await wait_for_button(9, "blue_key")
  const blue_key = step09_make_blue_key(shared_key, handshake_log)
  my_keys.save({ blue_key })
  await show_key_pair(9, "blue_key", blue_key)
}
