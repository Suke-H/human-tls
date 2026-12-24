import type { Hex } from "../keys.ts"

/**
 * 数字を16進にする。
 *
 * @param value - 数字
 * @param bytes - 何バイトで表すか
 * @returns 16進の文字列。例：`number(258, 2)` → `"0102"`
 */
export function number(value: number, bytes: number): Hex {
  return value.toString(16).padStart(bytes * 2, "0")
}

/**
 * データの先頭に、データの長さを付ける。
 *
 * @param content - データ（16進）
 * @param bytes - 長さを何バイトで表すか
 * @returns 長さを付けたデータ（16進）。例：`with_length("aabb", 2)` → `"0002aabb"`
 */
export function with_length(content: Hex, bytes: number): Hex {
  return number(content.length / 2, bytes) + content
}

/**
 * ClientHello や Certificate などのメッセージを組み立てる。
 *
 * @param type - メッセージの種類（16進）。例：ClientHello は `"01"`
 * @param content - メッセージの本文（16進）
 * @returns 種類、長さ、本文をつなげたメッセージ（16進）
 */
export function handshake_message(type: Hex, content: Hex): Hex {
  return type + with_length(content, 3)
}
