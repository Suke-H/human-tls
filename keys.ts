/** 16進の文字列。 */
export type Hex = string

/** 暗号化に使う鍵。 */
export type Key = {
  name: string
  secret: Hex     // key と iv の元になる秘密の値
  key: Hex        // AES-128-GCM の鍵
  iv: Hex
  count: number   // この鍵を使った回数
}

/** client が送るときの鍵と、server が送るときの鍵。 */
export type KeyPair = { client: Key; server: Key }

/** 自分が持っている鍵。 */
export type MyKeys = {
  private_key: Hex       // 自分の秘密鍵
  peer_public_key: Hex   // 相手の公開鍵
  shared_key: Hex        // 共通鍵

  green_key: KeyPair     // 握手のメッセージを暗号化する鍵
  blue_key: KeyPair      // 会話を暗号化する鍵
}

/** 自分の鍵を保存する。 */
export class Keys {
  private kept: Partial<MyKeys> = {}

  /**
   * 鍵を保存する。
   *
   * @param keys - 保存する鍵
   */
  save(keys: Partial<MyKeys>): void {
    Object.assign(this.kept, keys)
  }

  /**
   * 鍵を取り出す。
   *
   * @param name - 鍵の名前
   * @returns 鍵
   * @throws まだ保存していないとき
   */
  read<Name extends keyof MyKeys>(name: Name): MyKeys[Name] {
    const key = this.kept[name]
    if (key === undefined) throw new Error(`${name} をまだ持っていません`)
    return key
  }
}
