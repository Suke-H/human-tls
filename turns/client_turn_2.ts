import { lock, unlock } from "../crypto/lock.ts"
import { confirm, send, show, show_result, wait, wait_for_button, wait_for_check, wait_for_keys_button } from "../screen/chat.ts"
import { handshake_log, my_keys, role } from "../state.ts"
import { step06_check_certificate, step06_make_certificate, step06_make_keys } from "../steps/step06_certificate.ts"
import { step07_check_certificate_verify, step07_make_certificate_verify } from "../steps/step07_certificate_verify.ts"
import { step08_check_finished, step08_make_finished } from "../steps/step08_finished.ts"

/** client が Certificate から Finished までを送る。 */
export async function client_turn_2(): Promise<void> {
  if (role === "client") await client_sends()
  else await server_waits()
}

/** Certificate から Finished までを作って送る。 */
async function client_sends(): Promise<void> {
  const green_key = my_keys.read("green_key")

  // 手順 10　Certificate
  // 自分の証明書の公開鍵を server に渡す。次の署名を確かめてもらうため
  await wait_for_keys_button(10, "Certificate")
  const { certificate_private_key, certificate_public_key } = step06_make_keys()
  await show({ "自分の証明書の秘密鍵。相手に送らない": certificate_private_key, "自分の証明書の公開鍵": certificate_public_key })
  await wait_for_button(10, "Certificate")
  const certificate = step06_make_certificate(certificate_public_key)
  await send(lock(green_key.client, certificate))
  handshake_log.push(certificate)

  // 手順 11　CertificateVerify
  // ここまでの握手に、証明書の秘密鍵で署名する。証明書が本当に自分のものだと示すため
  await wait_for_button(11, "CertificateVerify")
  const certificate_verify = step07_make_certificate_verify("client", certificate_private_key, handshake_log)
  await send(lock(green_key.client, certificate_verify))
  handshake_log.push(certificate_verify)

  // 手順 12　Finished
  // ここまでの握手から計算した値を渡す。握手が途中で書き換えられていないと示すため
  await wait_for_button(12, "Finished")
  const finished = step08_make_finished(green_key.client, handshake_log)
  await send(lock(green_key.client, finished))
  handshake_log.push(finished)
}

/** Certificate から Finished までを待つ。 */
async function server_waits(): Promise<void> {
  const received = await wait([
    { step: 10, name: "Certificate" },
    { step: 11, name: "CertificateVerify" },
    { step: 12, name: "Finished" },
  ])

  const green_key = my_keys.read("green_key")

  // 手順 10　Certificate
  // client の証明書の公開鍵を受け取り、client の画面と同じか人が確かめる。次の署名を確かめるため
  await wait_for_check(10, "Certificate", received.Certificate)
  const certificate = unlock(green_key.client, received.Certificate)
  const { peer_certificate_public_key } = step06_check_certificate(certificate)
  await show_result(10)
  await confirm("client の「自分の証明書の公開鍵」と確認してください。", peer_certificate_public_key)
  handshake_log.push(certificate)

  // 手順 11　CertificateVerify
  // client の署名を、証明書の公開鍵で確かめる。証明書が本当に client のものだと分かる
  await wait_for_check(11, "CertificateVerify", received.CertificateVerify)
  const certificate_verify = unlock(green_key.client, received.CertificateVerify)
  step07_check_certificate_verify("client", peer_certificate_public_key, certificate_verify, handshake_log)
  await show_result(11)
  handshake_log.push(certificate_verify)

  // 手順 12　Finished
  // 届いた値が、自分の握手の記録から計算した値と同じか確かめる。握手が途中で書き換えられていないと分かる
  await wait_for_check(12, "Finished", received.Finished)
  const finished = unlock(green_key.client, received.Finished)
  step08_check_finished(green_key.client, finished, handshake_log)
  await show_result(12)
  handshake_log.push(finished)
}
