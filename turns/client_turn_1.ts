import { send, show, show_result, wait, wait_for_button, wait_for_check, wait_for_keys_button } from "../screen/chat.ts"
import { handshake_log, my_keys, role } from "../state.ts"
import { step01_check_client_hello, step01_make_client_hello, step01_make_keys } from "../steps/step01_client_hello.ts"

/** client が ClientHello を送る。 */
export async function client_turn_1(): Promise<void> {
  if (role === "client") await client_sends()
  else await server_waits()
}

/** ClientHello を作って送る。 */
async function client_sends(): Promise<void> {
  // 手順 1　ClientHello
  // 秘密鍵と公開鍵を作り、公開鍵を server に渡す。2人で同じ共通鍵を作るため
  await wait_for_keys_button(1, "ClientHello")
  const { private_key, public_key } = step01_make_keys()
  my_keys.save({ private_key })
  await show({ "client の秘密鍵。相手に送らない": private_key, "client の公開鍵": public_key })
  await wait_for_button(1, "ClientHello")
  const client_hello = step01_make_client_hello(public_key)
  await send(client_hello)
  handshake_log.push(client_hello)
}

/** ClientHello を待つ。 */
async function server_waits(): Promise<void> {
  const received = await wait([{ step: 1, name: "ClientHello" }])

  // 手順 1　ClientHello
  // client の公開鍵を受け取る。2人で同じ共通鍵を作るため
  await wait_for_check(1, "ClientHello", received.ClientHello)
  const client_hello = received.ClientHello
  const { public_key } = step01_check_client_hello(client_hello)
  my_keys.save({ peer_public_key: public_key })
  await show_result(1, { "client の公開鍵": public_key })
  handshake_log.push(client_hello)
}
