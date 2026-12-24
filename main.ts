import { stop } from "./screen/chat.ts"
import { client_turn_1 } from "./turns/client_turn_1.ts"
import { client_turn_2 } from "./turns/client_turn_2.ts"
import { server_turn_1 } from "./turns/server_turn_1.ts"
import { server_turn_2 } from "./turns/server_turn_2.ts"
import { talk } from "./turns/talk.ts"

/** TLS 1.3 の握手をして、会話する。 */
async function main(): Promise<void> {
  await client_turn_1()
  await server_turn_1()
  await client_turn_2()
  await server_turn_2()
  await talk()
}

main().catch(stop)
