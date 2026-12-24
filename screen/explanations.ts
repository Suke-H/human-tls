/** 手順の説明。 */
export type Explanation = {
  what: string      // 何をするか、何のためか
  make: string      // 作り方
  check?: string    // 受け取った側の確かめ方
  result?: string   // 確かめて分かったこと
}

/** 14手順の説明。手順の番号で取り出す。 */
export const EXPLANATIONS: Record<number, Explanation> = {
  1: {
    what: "client の公開鍵を server に渡す。2人で同じ共通鍵を作るため",
    make: "乱数から秘密鍵を作り、秘密鍵から公開鍵を計算する（X25519）。公開鍵、乱数、使える暗号の一覧を並べると ClientHello になる",
    check: "ClientHello の形が正しいか見て、中の KeyShare から client の公開鍵を取り出す",
    result: "形は正しく、client の公開鍵が入っていた。手順 3 で共通鍵を作るときに使う",
  },
  2: {
    what: "server の公開鍵を client に渡す。2人で同じ共通鍵を作るため",
    make: "乱数から秘密鍵を作り、秘密鍵から公開鍵を計算する（X25519）。公開鍵、乱数、選んだ暗号を並べると ServerHello になる",
    check: "ServerHello の形が正しいか見て、中の KeyShare から server の公開鍵を取り出す",
    result: "形は正しく、server の公開鍵が入っていた。手順 3 で共通鍵を作るときに使う",
  },
  3: {
    what: "2人がそれぞれの画面で、同じ green_key を作る。手順 4 から 12 の握手を暗号化するため",
    make: "自分の秘密鍵と相手の公開鍵から、共通鍵を計算する（X25519）。共通鍵に、ClientHello と ServerHello のハッシュを混ぜると green_key になる",
  },
  4: {
    what: "ClientHello で提案された設定に、server が返事をする。証明書を送り合う形式を、2人でそろえるため",
    make: "「証明書は公開鍵だけの形式で送り合う」という返事を並べて、green_key.server で暗号化する",
    check: "green_key.server で元に戻し、提案した形式への返事になっているか見る",
    result: "証明書は、公開鍵だけの形式で送り合うと決まった",
  },
  5: {
    what: "server が client に、証明書を見せるように頼む。client が本人か確かめるため",
    make: "「Ed25519 の署名で本人だと示してほしい」という頼みを並べて、green_key.server で暗号化する",
    check: "green_key.server で元に戻し、証明書を求める内容になっているか見る",
    result: "証明書を求められていた。手順 10 で client の証明書を見せる",
  },
  6: {
    what: "server の証明書を client に見せる。中の公開鍵で、手順 7 の署名を確かめてもらうため",
    make: "乱数から証明書の秘密鍵を作り、証明書の公開鍵を計算する（Ed25519）。公開鍵を Certificate に入れて、green_key.server で暗号化する",
    check: "green_key.server で元に戻し、中から server の証明書の公開鍵を取り出す",
    result: "server の証明書の公開鍵が入っていた。本当に server のものか、次に人が見比べる",
  },
  7: {
    what: "server が署名を見せる。手順 6 の証明書が、本当に自分のものだと示すため",
    make: "ClientHello から Certificate までのハッシュに、証明書の秘密鍵で署名して（Ed25519）、green_key.server で暗号化する",
    check: "green_key.server で元に戻し、中の署名を、手順 6 の証明書の公開鍵で確かめる",
    result: "署名は正しい。証明書の秘密鍵を持っている、server 本人だと分かった",
  },
  8: {
    what: "server が、ここまでの握手から計算した値を見せる。途中で書き換えられていないと示すため",
    make: "ClientHello から CertificateVerify までのハッシュと、green_key.server の元の値から計算して（HMAC）、green_key.server で暗号化する",
    check: "green_key.server で元に戻し、自分の握手の記録から計算した値と同じか見る",
    result: "同じ値だった。2人の握手の記録は同じで、途中で書き換えられていない",
  },
  9: {
    what: "2人がそれぞれの画面で、同じ blue_key を作る。手順 13 からのチケットと会話を暗号化するため",
    make: "手順 3 の共通鍵に、ClientHello から server の Finished までのハッシュを混ぜると blue_key になる",
  },
  10: {
    what: "client の証明書を server に見せる。中の公開鍵で、手順 11 の署名を確かめてもらうため",
    make: "乱数から証明書の秘密鍵を作り、証明書の公開鍵を計算する（Ed25519）。公開鍵を Certificate に入れて、green_key.client で暗号化する",
    check: "green_key.client で元に戻し、中から client の証明書の公開鍵を取り出す",
    result: "client の証明書の公開鍵が入っていた。本当に client のものか、次に人が見比べる",
  },
  11: {
    what: "client が署名を見せる。手順 10 の証明書が、本当に自分のものだと示すため",
    make: "ClientHello から client の Certificate までのハッシュに、証明書の秘密鍵で署名して（Ed25519）、green_key.client で暗号化する",
    check: "green_key.client で元に戻し、中の署名を、手順 10 の証明書の公開鍵で確かめる",
    result: "署名は正しい。証明書の秘密鍵を持っている、client 本人だと分かった",
  },
  12: {
    what: "client が、ここまでの握手から計算した値を見せる。途中で書き換えられていないと示すため",
    make: "ClientHello から client の CertificateVerify までのハッシュと、green_key.client の元の値から計算して（HMAC）、green_key.client で暗号化する",
    check: "green_key.client で元に戻し、自分の握手の記録から計算した値と同じか見る",
    result: "同じ値だった。2人の握手の記録は同じで、途中で書き換えられていない",
  },
  13: {
    what: "server が client にチケットを渡す。次に会話するとき、握手を短くするため",
    make: "乱数でチケットを作り、使える期限の1日と並べて、blue_key.server で暗号化する",
    check: "blue_key.server で元に戻し、チケットの形になっているか見る",
    result: "チケットを受け取った。これで握手は終わり。次から会話できる",
  },
  14: {
    what: "client から順番に、暗号化した会話の文を送り合う。2人だけが読めるようにするため",
    make: "client の文は blue_key.client で、server の文は blue_key.server で暗号化する",
    check: "送った人の blue_key で元に戻す。途中で書き換えられた文は、元に戻せない",
  },
}
