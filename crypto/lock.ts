import { gcm } from "@noble/ciphers/aes.js"
import { bytesToHex, bytesToUtf8, hexToBytes, utf8ToBytes } from "@noble/ciphers/utils.js"
import type { Hex, Key } from "../keys.ts"
import { number } from "./bytes.ts"

// TLSの ContentType
const HANDSHAKE = "16"
const APPLICATION_DATA = "17"

const TAG_LENGTH = 16

/**
 * 握手のメッセージを暗号化する。
 *
 * @param key - 送る人の鍵
 * @param message - メッセージ（16進）
 * @returns 暗号文（16進）
 */
export function lock(key: Key, message: Hex): Hex {
  return encrypt(key, message + HANDSHAKE)
}

/**
 * 握手の暗号文を復号する。
 *
 * @param key - 送った人の鍵
 * @param locked - 暗号文（16進）
 * @returns メッセージ（16進）
 * @throws 復号できないとき
 */
export function unlock(key: Key, locked: Hex): Hex {
  return decrypt(key, locked, HANDSHAKE)
}

/**
 * 会話の文を暗号化する。
 *
 * @param key - 送る人の鍵
 * @param text - 会話の文
 * @returns 暗号文（16進）
 */
export function lock_text(key: Key, text: string): Hex {
  return encrypt(key, bytesToHex(utf8ToBytes(text)) + APPLICATION_DATA)
}

/**
 * 会話の暗号文を復号する。
 *
 * @param key - 送った人の鍵
 * @param locked - 暗号文（16進）
 * @returns 会話の文
 * @throws 復号できないとき
 */
export function unlock_text(key: Key, locked: Hex): string {
  return bytesToUtf8(hexToBytes(decrypt(key, locked, APPLICATION_DATA)))
}

/**
 * AES-128-GCM で暗号化する。
 *
 * @param key - 送る人の鍵。`count` が1増える
 * @param content - データと種類（16進）
 * @returns 暗号文（16進）
 */
function encrypt(key: Key, content: Hex): Hex {
  const length = content.length / 2 + TAG_LENGTH
  const locked = gcm(hexToBytes(key.key), nonce(key), header(length)).encrypt(hexToBytes(content))
  key.count += 1
  return bytesToHex(locked)
}

/**
 * AES-128-GCM で復号する。
 *
 * @param key - 送った人の鍵。`count` が1増える
 * @param locked - 暗号文（16進）
 * @param type - 種類。`HANDSHAKE` か `APPLICATION_DATA`
 * @returns データ（16進）
 * @throws 復号できないとき、または種類が違うとき
 */
function decrypt(key: Key, locked: Hex, type: Hex): Hex {
  let content: Hex
  try {
    const opened = gcm(hexToBytes(key.key), nonce(key), header(locked.length / 2)).decrypt(hexToBytes(locked))
    content = bytesToHex(opened)
  } catch {
    throw new Error(`${key.name} で戻せません。値が違うか、順番が違います`)
  }
  key.count += 1
  if (!content.endsWith(type)) throw new Error("握手の値と会話の値が入れ替わっています")
  return content.slice(0, -2)
}

/**
 * AES-128-GCM の nonce を計算する。iv と `count` の XOR。
 *
 * @param key - 鍵
 * @returns nonce（12バイト）
 */
function nonce(key: Key): Uint8Array {
  const bytes = hexToBytes(key.iv)
  const count = hexToBytes(number(key.count, 12))
  return bytes.map((byte, i) => byte ^ count[i]!)
}

/**
 * TLSレコードのヘッダーを作る。
 *
 * @param length - 暗号文のバイト数
 * @returns ヘッダー（5バイト）
 */
function header(length: number): Uint8Array {
  return hexToBytes("170303" + number(length, 2))
}
