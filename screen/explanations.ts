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

/** 14手順の説明。手順の番号で取り出す。 */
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
    what: "「証明書には、公開鍵だけを入れて送り合おう」という client の提案に、server が「それでいい」という返事を、green_keyで暗号化して送る",
    make: "EncryptedExtensions = HEX(暗号化(green_key, 「公開鍵だけでいい」という返事))",
    check: "届いた値をgreen_keyで復号して、「公開鍵だけでいい」という返事が出てくるか",
    result: "その返事だった。証明書には、公開鍵だけを入れて送り合う",
  },
  5: {
    what: "server が client に、証明書を見せるように、green_keyで暗号化して頼む",
    make: "CertificateRequest = HEX(暗号化(green_key, 「Ed25519 で署名して」という頼み))",
    check: "届いた値をgreen_keyで復号して、「Ed25519 で署名して」という頼みが出てくるか",
    result: "その頼みだった。後で client の証明書を見せる",
  },
  6: {
    what: "server の証明書の公開鍵を、green_keyで暗号化して client に見せる",
    make: "Certificate = HEX(暗号化(green_key, server の証明書の公開鍵))",
    check: "届いた値をgreen_keyで復号して、証明書の公開鍵を取り出す",
    result: "取り出せた",
  },
  7: {
    what: "server が署名を、green_keyで暗号化して見せる",
    make: "CertificateVerify = HEX(暗号化(green_key, 署名(証明書の秘密鍵, ClientHello から Certificate までの全部の値)))",
    check: "届いた値をgreen_keyで復号して、出てきた署名を server の証明書の公開鍵で確かめる",
    result: "正しい署名だった。証明書の秘密鍵を持つ、server 本人だと分かった",
  },
  8: {
    what: "server が、ClientHello から CertificateVerify までの全部の値から計算した値を、green_keyで暗号化して見せる",
    make: "Finished = HEX(暗号化(green_key, ClientHello から CertificateVerify までの全部の値から計算した値))",
    check: "届いた値をgreen_keyで復号して、client の画面で計算した値と同じか",
    result: "同じ値だった。送り合った値は、書き換えられていない",
  },
  9: {
    what: "2人がそれぞれの画面で、同じ blue_key を作る",
    make: [
      "blue_key（server用） = 共通鍵 + ClientHello から server の Finished までの全部の値 + 「server用」の文字",
      "blue_key（client用） = 共通鍵 + ClientHello から server の Finished までの全部の値 + 「client用」の文字",
    ].join("\n"),
  },
  10: {
    what: "client の証明書の公開鍵を、green_keyで暗号化して server に見せる",
    make: "Certificate = HEX(暗号化(green_key, client の証明書の公開鍵))",
    check: "届いた値をgreen_keyで復号して、証明書の公開鍵を取り出す",
    result: "取り出せた",
  },
  11: {
    what: "client が署名を、green_keyで暗号化して見せる",
    make: "CertificateVerify = HEX(暗号化(green_key, 署名(証明書の秘密鍵, ClientHello から client の Certificate までの全部の値)))",
    check: "届いた値をgreen_keyで復号して、出てきた署名を client の証明書の公開鍵で確かめる",
    result: "正しい署名だった。証明書の秘密鍵を持つ、client 本人だと分かった",
  },
  12: {
    what: "client が、ClientHello から client の CertificateVerify までの全部の値から計算した値を、green_keyで暗号化して見せる",
    make: "Finished = HEX(暗号化(green_key, ClientHello から client の CertificateVerify までの全部の値から計算した値))",
    check: "届いた値をgreen_keyで復号して、server の画面で計算した値と同じか",
    result: "同じ値だった。送り合った値は、書き換えられていない",
  },
  13: {
    what: "server がチケットを、blue_keyで暗号化して client に渡す",
    make: "NewSessionTicket = HEX(暗号化(blue_key, 乱数で作ったチケット))",
    check: "届いた値をblue_keyで復号して、チケットが出てくるか",
    result: "チケットだった。これで握手は終わり",
  },
  14: {
    what: "これで通信が確立した！ようやく会話をblue_keyで暗号・復号し、送り合うことができる",
    make: "HEX(暗号化(blue_key, 会話の文))",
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
  6: {
    what: "server の証明書の秘密鍵と公開鍵を作る",
    make: "server の証明書の秘密鍵 = 乱数\nserver の証明書の公開鍵 = Ed25519(server の証明書の秘密鍵)",
  },
  10: {
    what: "client の証明書の秘密鍵と公開鍵を作る",
    make: "client の証明書の秘密鍵 = 乱数\nclient の証明書の公開鍵 = Ed25519(client の証明書の秘密鍵)",
  },
}

/** 大事な用語の説明。直後に来る手順の番号で取り出す。 */
export const TERMS: Record<number, Term> = {
  3: {
    title: "green_key とは",
    text: "「握手（この通信確立までの手順）」を暗号化する共通鍵",
  },
  4: {
    title: "証明書とは",
    text: "サーバやクライアントの身元を保証する電子証明書。文字列からなる",
  },
  5: {
    title: "署名とは",
    text: "証明書の持ち主であることを確かめる文字列。証明書の秘密鍵で作り、証明書の公開鍵で確かめる",
  },
  9: {
    title: "blue_key とは",
    text: "「会話」を暗号化する共通鍵",
  },
  13: {
    title: "チケットとは",
    text: "一度握手した相手だと示す値",
  },
}
