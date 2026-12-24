import { lock, unlock } from "../crypto/lock.ts"
import { send, show_result, wait, wait_for_button, wait_for_check } from "../screen/chat.ts"
import { handshake_log, my_keys, role } from "../state.ts"
import { step07_check_finished, step07_make_finished } from "../steps/step07_finished.ts"

/** client が Finished を送る。 */
export async function client_turn_2(): Promise<void> {
  if (role === "client") await client_sends()
  else await server_waits()
}

/** Finished を作って送る。 */
async function client_sends(): Promise<void> {
  const green_key = my_keys.read("green_key")

  // 手順 9　Finished
  // ここまでの握手から計算した値を渡す。握手が途中で書き換えられていないと示すため
  await wait_for_button(9, "Finished")
  const finished = step07_make_finished(green_key.client, handshake_log)
  await send(lock(green_key.client, finished))
  handshake_log.push(finished)
}

/** Finished を待つ。 */
async function server_waits(): Promise<void> {
  const green_key = my_keys.read("green_key")
  const received = await wait([{ step: 9, name: "Finished" }])

  // 手順 9　Finished
  // 届いた値が、自分の握手の記録から計算した値と同じか確かめる。握手が途中で書き換えられていないと分かる
  await wait_for_check(9, "Finished", received.Finished)
  const finished = unlock(green_key.client, received.Finished)
  step07_check_finished(green_key.client, finished, handshake_log)
  await show_result(9)
  handshake_log.push(finished)
}
