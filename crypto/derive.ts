import { expand, extract } from "@noble/hashes/hkdf.js"
import { sha256 } from "@noble/hashes/sha2.js"
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js"
import type { Hex, Key } from "../keys.ts"
import { number, with_length } from "./bytes.ts"

const ZERO: Hex = "00".repeat(32)

/**
 * メッセージをつなげて、SHA-256を計算する。
 *
 * @param log - メッセージの配列（16進）
 * @returns ハッシュ値（32バイト、16進）
 */
export function hash(log: Hex[]): Hex {
  return bytesToHex(sha256(hexToBytes(log.join(""))))
}

/**
 * HKDF-Expand-Label を計算する。
 *
 * @param secret - 元の秘密の値（16進）
 * @param label - 用途の名前。例：`"key"`、`"iv"`
 * @param context - ハッシュ値など（16進）。なければ空文字
 * @param length - 作るバイト数
 * @returns `length` バイトの値（16進）
 */
export function expand_label(secret: Hex, label: string, context: Hex, length: number): Hex {
  const info =
    number(length, 2) +
    with_length(bytesToHex(utf8ToBytes("tls13 " + label)), 1) +
    with_length(context, 1)
  return bytesToHex(expand(sha256, hexToBytes(secret), hexToBytes(info), length))
}

/**
 * Derive-Secret を計算する。
 *
 * @param secret - 元の秘密の値（16進）
 * @param label - 用途の名前。例：`"c hs traffic"`
 * @param log - メッセージの配列（16進）
 * @returns 秘密の値（32バイト、16進）
 */
export function derive_secret(secret: Hex, label: string, log: Hex[]): Hex {
  return expand_label(secret, label, hash(log), 32)
}

/**
 * Handshake Secret を計算する。green_key の元になる。
 *
 * @param shared_key - 共通鍵（16進）
 * @returns Handshake Secret（32バイト、16進）
 */
export function handshake_secret(shared_key: Hex): Hex {
  const early_secret = mix(ZERO, ZERO)
  return mix(derive_secret(early_secret, "derived", []), shared_key)
}

/**
 * Master Secret を計算する。blue_key の元になる。
 *
 * @param shared_key - 共通鍵（16進）
 * @returns Master Secret（32バイト、16進）
 */
export function master_secret(shared_key: Hex): Hex {
  return mix(derive_secret(handshake_secret(shared_key), "derived", []), ZERO)
}

/**
 * AES-128-GCM の鍵と iv を作る。
 *
 * @param name - 画面に表示する名前
 * @param secret - 元の秘密の値（16進）
 * @returns 鍵
 */
export function make_key(name: string, secret: Hex): Key {
  return {
    name,
    secret,
    key: expand_label(secret, "key", "", 16),
    iv: expand_label(secret, "iv", "", 12),
    count: 0,
  }
}

/**
 * HKDF-Extract を計算する。
 *
 * @param salt - 前の段階の秘密の値（16進）
 * @param material - 新しく加える値（16進）
 * @returns 秘密の値（32バイト、16進）
 */
function mix(salt: Hex, material: Hex): Hex {
  return bytesToHex(extract(sha256, hexToBytes(material), hexToBytes(salt)))
}
