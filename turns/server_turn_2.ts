import { lock, unlock } from "../crypto/lock.ts"
import { send, show_result, wait, wait_for_button, wait_for_check } from "../screen/chat.ts"
import { my_keys, role } from "../state.ts"
import { step13_check_new_session_ticket, step13_make_new_session_ticket } from "../steps/step13_new_session_ticket.ts"

/** server が NewSessionTicket を送る。 */
export async function server_turn_2(): Promise<void> {
  if (role === "server") await server_sends()
  else await client_waits()
}

/** NewSessionTicket を作って送る。 */
async function server_sends(): Promise<void> {
  // 手順 13　NewSessionTicket
  // チケットを client に渡す。次に会話するとき、握手を短くするため
  await wait_for_button(13, "NewSessionTicket")
  const blue_key = my_keys.read("blue_key")
  const new_session_ticket = step13_make_new_session_ticket()
  await send(13, "NewSessionTicket", lock(blue_key.server, new_session_ticket), blue_key.server)
}

/** NewSessionTicket を待つ。 */
async function client_waits(): Promise<void> {
  const blue_key = my_keys.read("blue_key")
  const received = await wait([{ step: 13, name: "NewSessionTicket" }])

  // 手順 13　NewSessionTicket
  // チケットを受け取る。次に会話するとき、握手を短くするため
  await wait_for_check(13, "NewSessionTicket", received.NewSessionTicket, blue_key.server)
  const new_session_ticket = unlock(blue_key.server, received.NewSessionTicket)
  step13_check_new_session_ticket(new_session_ticket)
  await show_result(13, "NewSessionTicket", { "元に戻した NewSessionTicket": new_session_ticket })
}
