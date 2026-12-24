import type { Hex, KeyPair } from "../keys.ts"
import { role, talk_log, type Role } from "../state.ts"
import { EXPLANATIONS, KEYS_EXPLANATIONS, TERMS } from "./explanations.ts"

const peer: Role = role === "client" ? "server" : "client"

const ICONS: Record<Role, string> = {
  client: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20"/></svg>',
  server: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="7" rx="1.5"/><rect x="4" y="13.5" width="16" height="7" rx="1.5"/><path d="M8 7h.01M8 17h.01"/></svg>',
}

/** 相手の番の手順の1つ。 */
export type PeerStep = {
  step: number       // 手順の番号
  name: string       // 作るものの名前
  not_sent?: true    // 2人がそれぞれ作る鍵。値は届かない
  explained?: true   // 説明を表示済み
}

/** 届いた値。送られてこない手順は含まない。 */
type Received<Steps extends readonly PeerStep[]> = {
  [Step in Steps[number] as Step extends { not_sent: true } ? never : Step["name"]]: Hex
}

// 表示の速さ（ミリ秒）
const LINE_PAUSE = 400
const VALUE_DURATION = 1200
const POST_PAUSE = 500
const WORK_DURATION = 1000

const log = element("log")
const progress = element("progress")
const form = element("form") as HTMLFormElement
const label = element("label")
const box = element("box") as HTMLTextAreaElement
const submit = element("submit")
const error = element("error")

let sent_in_turn: Hex[] = []
let sent_post: HTMLElement                         // 最後に送る値を表示した、自分の発言
let own_post: HTMLElement                          // 今の手順の、自分の発言
let last_post: HTMLElement | undefined             // 最後に表示した発言
const peer_posts = new Map<number, HTMLElement>()  // 左に並んだ相手の発言。手順の番号で取り出す
const sent = new Set<Hex>()

element("who").append(icon(role), `自分は ${role}`)
element("new-talk").setAttribute("href", `?role=${role}`)
element("copy-talk").onclick = event => copy(
  event.currentTarget as HTMLElement,
  talk_log.map(({ who, text }) => `${who}: ${text}`).join("\n"))
form.hidden = true

box.addEventListener("input", () => { error.textContent = "" })
box.addEventListener("keydown", event => {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return
  event.preventDefault()
  form.requestSubmit()
})

/**
 * 自分の手順と作り方を右に表示して、「作る」が押されるのを待つ。相手の同じ手順が左にあれば、そのすぐ下に表示する。
 *
 * @param step - 手順の番号
 * @param name - 作るものの名前。例：`"Certificate"`
 */
export async function wait_for_button(step: number, name: string): Promise<void> {
  progress.textContent = `${step_name(step, name)}：自分の番`
  const { what, make } = EXPLANATIONS[step]!
  const above = peer_posts.get(step)
  if (!above) await add_term(step)
  const lines = above ? [`作り方：\n${make}`] : [what, `作り方：\n${make}`]
  own_post = await add_post(role, [step_name(step, name), ...lines], above)
  await work(own_post, "作る", "作っています")
}

/**
 * メッセージの前に作る秘密鍵と公開鍵の作り方を右に表示して、「作る」が押されるのを待つ。
 *
 * @param step - 手順の番号
 * @param name - 手順の名前。例：`"Certificate"`
 */
export async function wait_for_keys_button(step: number, name: string): Promise<void> {
  progress.textContent = `${step_name(step, name)}：自分の番`
  const { what, make } = KEYS_EXPLANATIONS[step]!
  own_post = await add_post(role, [step_name(step, name), what, `作り方：\n${make}`])
  await work(own_post, "作る", "作っています")
}

/**
 * 届いた値を左に、確かめ方をそのすぐ下の右に表示して、「確かめる」が押されるのを待つ。
 *
 * @param step - 手順の番号
 * @param name - メッセージの名前。例：`"Certificate"`
 * @param value - 届いた値（16進）
 */
export async function wait_for_check(step: number, name: string, value: Hex): Promise<void> {
  await show_received(step, value)
  progress.textContent = `${step_name(step, name)}：自分が確かめる番`
  const lines = [step_name(step, name), `確かめ方：${EXPLANATIONS[step]!.check}`]
  own_post = await add_post(role, lines, peer_posts.get(step))
  await work(own_post, "確かめる", "確かめています")
}

/**
 * 確かめて分かったことを、確かめ方と同じ発言に加える。
 *
 * @param step - 手順の番号
 * @param values - 中に入っていた値の名前と、値（16進）
 */
export async function show_result(step: number, values: Record<string, Hex> = {}): Promise<void> {
  await add_lines(own_post, [`結果：${EXPLANATIONS[step]!.result}`])
  await show(values)
}

/**
 * 会話を始める前に、会話の手順の説明を右に表示する。
 *
 * @param step - 手順の番号
 * @param name - メッセージの名前
 */
export async function show_talk_step(step: number, name: string): Promise<void> {
  await end_turn()
  const { what, make, check } = EXPLANATIONS[step]!
  await add_post(role, [step_name(step, name), what, `送るとき：${make}`, `届いたとき：${check}`])
}

/**
 * 届いた値を、左にある同じ手順の発言に加える。
 *
 * @param step - 手順の番号
 * @param value - 届いた値（16進）
 */
export async function show_received(step: number, value: Hex): Promise<void> {
  last_post = peer_posts.get(step)!
  await add_lines(last_post, [value])
}

/**
 * 相手に送る値を、今の手順の発言に加える。
 *
 * @param value - 相手に送る値（16進）
 */
export async function send(value: Hex): Promise<void> {
  sent.add(value)
  sent_in_turn.push(value)
  sent_post = own_post
  await add_lines(sent_post, [value])
}

/**
 * 会話の文と、暗号化した値を右に表示する。
 *
 * @param text - 会話の文
 * @param value - 相手に送る値（16進）
 */
export async function send_text(text: string, value: Hex): Promise<void> {
  own_post = await add_post(role, [text])
  await send(value)
}

/**
 * 相手の番の手順と説明を左に全部表示して、相手から届いた値が入力されるのを待つ。
 *
 * @param steps - 相手の番の手順
 * @returns 届いた値（16進）。手順の名前で取り出す
 */
export async function wait<const Steps extends readonly PeerStep[]>(steps: Steps): Promise<Received<Steps>> {
  await end_turn()
  const first = steps[0]!.step
  const last = steps.at(-1)!.step
  const range = first === last ? `手順 ${first} / 11` : `手順 ${first} から ${last} / 11`
  progress.textContent = `${range}：${peer} からの値を待っています`

  let count = 0
  peer_posts.clear()
  for (const { step, name, not_sent, explained } of steps) {
    const title = step_name(step, name)
    if (!explained) await add_term(step)
    const { what, make } = EXPLANATIONS[step]!
    const lines = not_sent ? [what] : [what, `作り方：\n${make}`]
    peer_posts.set(step, await add_post(peer, explained ? [title] : [title, ...lines]))
    if (!not_sent) count += 1
  }
  const waiting = await add_post(peer, [`${peer} からの値を待っています`])
  waiting.querySelector("article")!.append(moving_dots())
  scroll()

  const names = steps.filter(step => !step.not_sent).map(step => step.name)
  const question = count === 1 ? `${peer} から受け取った ${names[0]}` : `${peer} から受け取った${count}個の値`
  const values = await input(question, "受け取る", text => read_values(text, count))
  waiting.remove()
  return Object.fromEntries(names.map((name, i) => [name, values[i]!])) as Received<Steps>
}

/**
 * 質問と値を今の手順の発言に加えて、「同じ」が押されるのを待つ。
 *
 * @param question - 質問
 * @param value - 確かめる値（16進）
 * @throws 「違う」が押されたとき
 */
export async function confirm(question: string, value: Hex): Promise<void> {
  progress.textContent = "公開鍵の確認：自分の番"
  const post = own_post
  await add_lines(post, [question, value])
  const same = add_button(post, "同じ")
  const different = add_button(post, "違う")
  return new Promise((resolve, reject) => {
    const answer = (text: string) => {
      same.remove()
      different.remove()
      post.querySelector("article")!.append(paragraph(`答え：${text}`))
    }
    same.onclick = () => {
      answer("同じ")
      resolve()
    }
    different.onclick = () => {
      answer("違う")
      reject(new Error("証明書の公開鍵が、相手のものと違います"))
    }
  })
}

/**
 * 会話の文が入力されるのを待つ。
 *
 * @returns 入力された文
 */
export async function write(): Promise<string> {
  await end_turn()
  progress.textContent = `${step_name(11, "Application Data")}：自分の番`
  return input("会話の文", "送る", text => text)
}

/**
 * 最後に値が届いた発言に、復号した会話の文を加える。
 *
 * @param text - 会話の文
 */
export function add_text(text: string): void {
  const p = paragraph(text)
  last_post!.querySelector("article")!.append(p)
  p.scrollIntoView({ block: "nearest" })
}

/**
 * 自分が持っている値を、今の手順の発言に加える。
 *
 * @param values - 名前と値（16進）
 */
export async function show(values: Record<string, Hex>): Promise<void> {
  await add_lines(own_post, Object.entries(values).map(([name, value]) => `${name}\n${value}`))
}

/**
 * 作った鍵を、今の手順の発言に加える。
 *
 * @param pair - 鍵
 */
export async function show_key_pair(pair: KeyPair): Promise<void> {
  await show({ [pair.server.name]: pair.server.key, [pair.client.name]: pair.client.key })
}

/**
 * 止まった理由を表示して、入力できなくする。
 *
 * @param reason - 止まった理由
 */
export async function stop(reason: unknown): Promise<void> {
  console.error(reason)
  const message = reason instanceof Error ? reason.message : String(reason)
  progress.textContent = "止まりました"
  form.hidden = true
  await add_post(role, [`止まりました。${message}`, "2人とも画面を開き直して、最初からやり直してください"], last_post)
}

/**
 * ボタンを表示して、押されたら少しの間、作業中と表示する。
 *
 * @param post - ボタンを加える発言
 * @param title - ボタンの文字
 * @param doing - 作業中に表示する文
 */
async function work(post: HTMLElement, title: string, doing: string): Promise<void> {
  const button = add_button(post, title)
  button.focus({ preventScroll: true })
  await new Promise(resolve => { button.onclick = resolve })
  const status = paragraph(doing)
  const working = moving_dots()
  button.replaceWith(status, working)
  working.scrollIntoView({ block: "nearest" })
  await sleep(WORK_DURATION)
  status.remove()
  working.remove()
}

/**
 * 入力欄を表示して、正しく入力されるまで待つ。
 *
 * @param question - 入力欄の上に表示する文
 * @param button - ボタンの文字
 * @param parse - 入力された文字を読み取る関数。間違っていればエラーを投げる
 * @returns `parse` が返した値
 */
function input<Value>(question: string, button: string, parse: (text: string) => Value): Promise<Value> {
  label.textContent = question
  submit.textContent = button
  form.hidden = false
  box.focus()
  scroll()
  return new Promise(resolve => {
    form.onsubmit = event => {
      event.preventDefault()
      const text = box.value.trim()
      try {
        if (text === "") throw new Error("入力してください")
        const value = parse(text)
        box.value = ""
        form.onsubmit = null
        form.hidden = true
        resolve(value)
      } catch (reason) {
        error.textContent = (reason as Error).message
      }
    }
  })
}

/**
 * 入力された文字を、16進の値に分ける。
 *
 * @param text - 入力された文字。値が複数あれば、改行か空白で区切る
 * @param expected - 必要な値の個数
 * @returns 値の配列（16進）
 * @throws 16進でないとき、自分が送った値のとき、または個数が違うとき
 */
function read_values(text: string, expected: number): Hex[] {
  const values = text.toLowerCase().split(/\s+/)
  for (const value of values) {
    if (!/^([0-9a-f]{2})+$/.test(value)) throw new Error("値が途中で切れているか、0-9 と a-f 以外の文字が入っています")
    if (sent.has(value)) throw new Error("これは自分が送った値です。相手の値を入力してください")
  }
  if (values.length !== expected) throw new Error(`値は${expected}個必要です。今は${values.length}個です`)
  return values
}

/** 自分の番に送る値を、まとめて1つのボタンでコピーできるようにする。 */
async function end_turn(): Promise<void> {
  const count = sent_in_turn.length
  if (count === 0) return
  const values = sent_in_turn.join("\n")
  sent_in_turn = []
  const line = count === 1 ? `この値を ${peer} に送ってください` : `${count}個の値を ${peer} に送ってください`
  let post = sent_post
  if (post === last_post) await add_lines(post, [line])
  else post = await add_post(role, [line])
  const button = add_button(post, count === 1 ? "コピー" : "まとめてコピー")
  button.onclick = () => copy(button, values)
}

/**
 * 手順の番号と名前をつなげる。
 *
 * @param step - 手順の番号
 * @param name - 名前
 * @returns 例：`"手順 5 / 11　Certificate"`
 */
function step_name(step: number, name: string): string {
  return `手順 ${step} / 11　${name}`
}

/**
 * アイコンと名前を付けた発言を加えて、1行ずつ表示する。自分は右、相手は左に表示する。
 *
 * @param who - 発言した人
 * @param lines - 表示する行
 * @param above - この発言のすぐ下に割り込ませる。省略すると一番下に加える
 * @returns 加えた発言
 */
async function add_post(who: Role, lines: string[], above?: HTMLElement): Promise<HTMLElement> {
  const post = document.createElement("section")
  post.className = who === role ? "post mine" : "post"
  post.append(icon(who), post_name(who), document.createElement("article"))
  if (above) above.after(post)
  else log.append(post)
  last_post = post
  await add_lines(post, lines)
  return post
}

/**
 * 手順の前に、大事な用語の説明を表示する。用語がない手順では何もしない。
 *
 * @param step - 手順の番号
 */
async function add_term(step: number): Promise<void> {
  for (const { title, text } of TERMS[step] ?? []) {
    const post = document.createElement("section")
    post.className = "post term"
    post.append(post_name("用語"), document.createElement("article"))
    log.append(post)
    await add_lines(post, [title, text])
  }
}

/**
 * 吹き出しの上に表示する名前を作る。
 *
 * @param text - 名前
 * @returns 名前
 */
function post_name(text: string): HTMLElement {
  const name = paragraph(text)
  name.className = "name"
  return name
}

/**
 * 発言に、1行ずつ加える。
 *
 * @param post - 発言
 * @param lines - 加える行
 */
async function add_lines(post: HTMLElement, lines: string[]): Promise<void> {
  const bubble = post.querySelector("article")!
  for (const line of lines) {
    const p = paragraph("")
    bubble.append(p)
    await reveal(p, line)
  }
  await sleep(POST_PAUSE)
}

/**
 * 段落に文字を表示する。16進の値は、先頭から少しずつ表示する。
 *
 * @param p - 段落
 * @param text - 表示する文字
 */
async function reveal(p: HTMLElement, text: string): Promise<void> {
  const animated = /[0-9a-f]{24}$/.test(text) && !matchMedia("(prefers-reduced-motion: reduce)").matches
  if (animated) {
    const started = performance.now()
    let shown = 0
    while (shown < 1) {
      shown = Math.min((performance.now() - started) / VALUE_DURATION, 1)
      p.textContent = text.slice(0, Math.ceil(text.length * shown))
      p.scrollIntoView({ block: "nearest" })
      await sleep(16)
    }
  }
  p.textContent = text
  p.scrollIntoView({ block: "nearest" })
  await sleep(LINE_PAUSE)
}

/**
 * 決まった時間だけ待つ。
 *
 * @param duration - 待つ時間（ミリ秒）
 */
function sleep(duration: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, duration))
}

/**
 * client か server のアイコンを作る。
 *
 * @param who - アイコンの人
 * @returns アイコン
 */
function icon(who: Role): HTMLElement {
  const circle = document.createElement("span")
  circle.className = "icon"
  circle.innerHTML = ICONS[who]
  return circle
}

/**
 * 動く3つの点を作る。
 *
 * @returns 点
 */
function moving_dots(): HTMLElement {
  const dots = document.createElement("div")
  dots.className = "working"
  dots.setAttribute("aria-hidden", "true")
  dots.append(...[1, 2, 3].map(() => document.createElement("i")))
  return dots
}

/**
 * 発言にボタンを加える。
 *
 * @param post - 発言
 * @param title - ボタンの文字
 * @returns 加えたボタン
 */
function add_button(post: HTMLElement, title: string): HTMLButtonElement {
  const button = document.createElement("button")
  button.type = "button"
  button.textContent = title
  post.querySelector("article")!.append(button)
  button.scrollIntoView({ block: "nearest" })
  return button
}

/**
 * 段落を作る。
 *
 * @param text - 表示する文字
 * @returns 段落
 */
function paragraph(text: string): HTMLElement {
  const p = document.createElement("p")
  p.textContent = text
  return p
}

/**
 * 値をコピーして、結果をボタンに表示する。
 *
 * @param button - 押されたボタン
 * @param value - コピーする値
 */
async function copy(button: HTMLElement, value: string): Promise<void> {
  const title = button.dataset.title ??= button.textContent ?? ""
  try {
    await navigator.clipboard.writeText(value)
    button.textContent = "コピーしました"
  } catch {
    button.textContent = "コピーできませんでした"
  }
  setTimeout(() => { button.textContent = title }, 1500)
}

/** 一番下まで動かす。 */
function scroll(): void {
  log.scrollTop = log.scrollHeight
}

/**
 * 画面の部品を取り出す。
 *
 * @param id - 部品のid
 * @returns 部品
 */
function element(id: string): HTMLElement {
  return document.getElementById(id)!
}
