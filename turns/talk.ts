import { lock_text, unlock_text } from "../crypto/lock.ts"
import type { Key } from "../keys.ts"
import { add_text, send, show_received, show_talk_step, wait, write } from "../screen/chat.ts"
import { my_keys, role, talk_log } from "../state.ts"

/** client から順番に、交互に会話する。 */
export async function talk(): Promise<void> {
  const blue_key = my_keys.read("blue_key")

  // 手順 14　Application Data
  // 会話の文を blue_key で暗号化して、交互に送り合う。2人だけが読めるようにするため
  await show_talk_step(14, "Application Data")
  while (true) {
    if (role === "client") {
      talk_log.push({ who: "client", text: await say(blue_key.client) })
      talk_log.push({ who: "server", text: await read(blue_key.server) })
    } else {
      talk_log.push({ who: "client", text: await read(blue_key.client) })
      talk_log.push({ who: "server", text: await say(blue_key.server) })
    }
  }
}

/**
 * 入力した文を暗号化して送る。
 *
 * @param key - 自分の blue_key
 * @returns 入力した文
 */
async function say(key: Key): Promise<string> {
  const text = await write()
  await send(14, "Application Data", lock_text(key, text), key, text)
  return text
}

/**
 * 相手の暗号文を待って、復号する。
 *
 * @param key - 相手の blue_key
 * @returns 相手が入力した文
 */
async function read(key: Key): Promise<string> {
  const received = await wait([{ step: 14, name: "Application Data", explained: true }])
  await show_received(14, "Application Data", received["Application Data"], key)
  const text = unlock_text(key, received["Application Data"])
  add_text(text)
  return text
}
