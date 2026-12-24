/** 手順の説明。 */
export type Explanation = {
  what: string      // 何をするか
  make: string      // 作り方
  check?: string    // 受け取った側の確かめ方
  result?: string   // 確かめて分かったこと
}

/** メッセージの前に作る、秘密鍵と公開鍵の説明。 */
export type KeysExplanation = {
  what: string   // 何を作るか
  make: string   // 作り方
}

/** 大事な用語の説明。 */
export type Term = {
  title: string   // 見出し。例：`"green_key とは"`
  text: string    // 何か
}

/** 11手順の説明。手順の番号で取り出す。 */
export const EXPLANATIONS: Record<number, Explanation> = {
  1: {
    what: "client の公開鍵を server に渡す",
    make: "ClientHello = HEX(別の乱数 + 使う暗号（例：AES-128-GCM） + client の公開鍵)",
    check: "使う暗号（例：AES-128-GCM）が、server の使えるものか",
    result: "使えるものだった",
  },
  2: {
    what: "server の公開鍵を client に渡す",
    make: "ServerHello = HEX(別の乱数 + 使う暗号（例：AES-128-GCM） + server の公開鍵)",
    check: "使う暗号（例：AES-128-GCM）が、client の送ったものと同じか",
    result: "同じだった",
  },
  3: {
    what: "2人がそれぞれの画面で、同じ green_key を作る",
    make: [
      "共通鍵 = client の秘密鍵 + server の公開鍵 = server の秘密鍵 + client の公開鍵",
      "green_key（server用） = 共通鍵 + ClientHello + ServerHello + 「server用」の文字",
      "green_key（client用） = 共通鍵 + ClientHello + ServerHello + 「client用」の文字",
    ].join("\n"),
  },
  4: {
    what: "公開鍵だけの証明書（02）を使う、と知らせる",
    make: [
      "知らせ = 0800000700050014000102（最後の 02 が「公開鍵だけの証明書」）",
      "EncryptedExtensions = 知らせを、green_keyで暗号化",
    ].join("\n"),
    check: "届いた値をgreen_keyで復号して、0800000700050014000102 になるか",
    result: "なった。公開鍵だけの証明書を使う",
  },
  5: {
    what: "server の証明書の公開鍵を、green_keyで暗号化して client に見せる",
    make: "Certificate = server の証明書の公開鍵を、green_keyで暗号化",
    check: "届いた値をgreen_keyで復号して、証明書の公開鍵を取り出す",
    result: "取り出せた",
  },
  6: {
    what: "server が署名を、green_keyで暗号化して見せる",
    make: [
      "署名 = 証明書の秘密鍵 + ClientHello から Certificate までの全部の値",
      "CertificateVerify = 署名を、green_keyで暗号化",
    ].join("\n"),
    check: "届いた値をgreen_keyで復号して、出てきた署名を server の証明書の公開鍵で確かめる",
    result: "正しい署名だった。証明書の秘密鍵を持つ、server 本人だと分かった",
  },
  7: {
    what: "server が Finished を、green_keyで暗号化して client に見せる",
    make: [
      "確認の値 = green_key（server用） + ClientHello から CertificateVerify までの全部の値",
      "Finished = 確認の値を、green_keyで暗号化",
    ].join("\n"),
    check: "届いた値をgreen_keyで復号して出てきた確認の値と、client が同じ式で計算した確認の値が同じか",
    result: "同じだった。送り合った値は、書き換えられていない",
  },
  8: {
    what: "2人がそれぞれの画面で、同じ blue_key を作る",
    make: [
      "blue_key（server用） = 共通鍵 + ClientHello から server の Finished までの全部の値 + 「server用」の文字",
      "blue_key（client用） = 共通鍵 + ClientHello から server の Finished までの全部の値 + 「client用」の文字",
    ].join("\n"),
  },
  9: {
    what: "client が Finished を、green_keyで暗号化して server に見せる",
    make: [
      "確認の値 = green_key（client用） + ClientHello から server の Finished までの全部の値",
      "Finished = 確認の値を、green_keyで暗号化",
    ].join("\n"),
    check: "届いた値をgreen_keyで復号して出てきた確認の値と、server が同じ式で計算した確認の値が同じか",
    result: "同じだった。送り合った値は、書き換えられていない",
  },
  10: {
    what: "server がチケットを、blue_keyで暗号化して client に渡す",
    make: "NewSessionTicket = 乱数で作ったチケットを、blue_keyで暗号化",
    check: "届いた値をblue_keyで復号して、チケットが出てくるか",
    result: "チケットだった。これで握手は終わり",
  },
  11: {
    what: "これで通信が確立した！ようやく会話をblue_keyで暗号・復号し、送り合うことができる",
    make: "会話の文を、blue_keyで暗号化する",
    check: "届いた値をblue_keyで復号する",
  },
}

/** メッセージの前に作る、秘密鍵と公開鍵の説明。手順の番号で取り出す。 */
export const KEYS_EXPLANATIONS: Record<number, KeysExplanation> = {
  1: {
    what: "client の秘密鍵と公開鍵を作る",
    make: "client の秘密鍵 = 乱数\nclient の公開鍵 = X25519(client の秘密鍵)",
  },
  2: {
    what: "server の秘密鍵と公開鍵を作る",
    make: "server の秘密鍵 = 乱数\nserver の公開鍵 = X25519(server の秘密鍵)",
  },
  5: {
    what: "server の証明書の秘密鍵と公開鍵を作る",
    make: "server の証明書の秘密鍵 = 乱数\nserver の証明書の公開鍵 = Ed25519(server の証明書の秘密鍵)",
  },
}

/** 大事な用語の説明。直後に来る手順の番号で取り出す。 */
export const TERMS: Record<number, Term[]> = {
  3: [{
    title: "green_key とは",
    text: "「握手（この通信確立までの手順）」を暗号化する共通鍵",
  }],
  4: [{
    title: "証明書とは",
    text: "サーバやクライアントの身元を保証する電子証明書。文字列からなる",
  }, {
    title: "EncryptedExtensions とは",
    text: "証明書の種類を、server が client に知らせる文字列。種類は、名前や期限も入ったふつうの証明書（00）と、公開鍵だけの証明書（02）がある",
  }],
  6: [{
    title: "署名とは",
    text: "証明書の持ち主であることを確かめる文字列。証明書の秘密鍵で作り、証明書の公開鍵で確かめる",
  }],
  7: [{
    title: "Finished とは",
    text: "送り合った値が、途中で書き換えられていないことを確かめる文字列",
  }],
  8: [{
    title: "blue_key とは",
    text: "「会話」を暗号化する共通鍵",
  }],
  10: [{
    title: "チケットとは",
    text: "一度握手した相手だと示す値",
  }],
}
