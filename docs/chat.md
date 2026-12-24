# client の画面の全チャット

左が server、右（字下げ）が client。長い値は途中を `…` で省き、作るたびに変わる値は `(値)` と書く。

---

## 手順 1

> > **client**　手順 1 / 11　ClientHello
> >
> > client の秘密鍵と公開鍵を作る
> >
> > 作り方：<br>
> > client の秘密鍵 = 乱数<br>
> > client の公開鍵 = X25519(client の秘密鍵)
> >
> > `[作る]`
> >
> > client の秘密鍵。相手に送らない<br>`(値)`
> >
> > client の公開鍵<br>`aff3860f…d3b1a149`

> > **client**　手順 1 / 11　ClientHello
> >
> > client の公開鍵を server に渡す
> >
> > 作り方：<br>
> > ClientHello = HEX(別の乱数 + 使う暗号（例：AES-128-GCM） + client の公開鍵)
> >
> > `[作る]`
> >
> > `0100007e…d3b1a149`
> >
> > この値を server に送ってください　`[コピー]`

---

## 手順 2 から 8

server の手順 2 から 8 が左に並ぶ。5個の値を貼ると、それぞれのすぐ下に client の返事が入る。

> **server**　手順 2 / 11　ServerHello
>
> server の公開鍵を client に渡す
>
> 作り方：<br>
> ServerHello = HEX(別の乱数 + 使う暗号（例：AES-128-GCM） + server の公開鍵)
>
> `02000056…8747491b`

> > **client**　手順 2 / 11　ServerHello
> >
> > 確かめ方：使う暗号（例：AES-128-GCM）が、client の送ったものと同じか
> >
> > `[確かめる]`
> >
> > 結果：同じだった
> >
> > server の公開鍵<br>`5566d03f…8747491b`

**用語：green_key とは**<br>
「握手（この通信確立までの手順）」を暗号化する共通鍵

> **server**　手順 3 / 11　green_key
>
> 2人がそれぞれの画面で、同じ green_key を作る

> > **client**　手順 3 / 11　green_key
> >
> > 作り方：<br>
> > 共通鍵 = client の秘密鍵 + server の公開鍵 = server の秘密鍵 + client の公開鍵<br>
> > green_key（server用） = 共通鍵 + ClientHello + ServerHello + 「server用」の文字<br>
> > green_key（client用） = 共通鍵 + ClientHello + ServerHello + 「client用」の文字
> >
> > `[作る]`
> >
> > green_key（server用）<br>`(値)`
> >
> > green_key（client用）<br>`(値)`

**用語：証明書とは**<br>
サーバやクライアントの身元を保証する電子証明書。文字列からなる

出典：[IPA TLS暗号設定ガイドライン](https://www.ipa.go.jp/security/crypto/guideline/gmcbt80000005ufv-att/ipa-cryptrec-gl-3001-3.1.1.pdf) 11ページと、16ページの 2.3 節（画面には出さない）

**用語：EncryptedExtensions とは**<br>
証明書の種類を、server が client に知らせる文字列。種類は、名前や期限も入ったふつうの証明書（00）と、公開鍵だけの証明書（02）がある

> **server**　手順 4 / 11　EncryptedExtensions
>
> 公開鍵だけの証明書（02）を使う、と知らせる
>
> 作り方：<br>
> 知らせ = 0800000700050014000102（最後の 02 が「公開鍵だけの証明書」）<br>
> EncryptedExtensions = 知らせを、green_keyで暗号化
>
> `9d14263d…5f2d9735`

> > **client**　手順 4 / 11　EncryptedExtensions
> >
> > 確かめ方：届いた値をgreen_keyで復号して、0800000700050014000102 になるか
> >
> > `[確かめる]`
> >
> > 結果：なった。公開鍵だけの証明書を使う

> **server**　手順 5 / 11　Certificate
>
> server の証明書の公開鍵を、green_keyで暗号化して client に見せる
>
> 作り方：<br>
> Certificate = server の証明書の公開鍵を、green_keyで暗号化
>
> `d281be80…20fc3743`

> > **client**　手順 5 / 11　Certificate
> >
> > 確かめ方：届いた値をgreen_keyで復号して、証明書の公開鍵を取り出す
> >
> > `[確かめる]`
> >
> > 結果：取り出せた
> >
> > server の「自分の証明書の公開鍵」と確認してください。
> >
> > `6e86a1af…41fb058f`
> >
> > `[同じ]` `[違う]`

**用語：署名とは**<br>
証明書の持ち主であることを確かめる文字列。証明書の秘密鍵で作り、証明書の公開鍵で確かめる

出典：[RFC 8446（TLS 1.3）](https://www.rfc-editor.org/rfc/rfc8446.html) 4.4.3 節（画面には出さない）

> **server**　手順 6 / 11　CertificateVerify
>
> server が署名を、green_keyで暗号化して見せる
>
> 作り方：<br>
> 署名 = 証明書の秘密鍵 + ClientHello から Certificate までの全部の値<br>
> CertificateVerify = 署名を、green_keyで暗号化
>
> `83b6bc4f…738d72be`

> > **client**　手順 6 / 11　CertificateVerify
> >
> > 確かめ方：届いた値をgreen_keyで復号して、出てきた署名を server の証明書の公開鍵で確かめる
> >
> > `[確かめる]`
> >
> > 結果：正しい署名だった。証明書の秘密鍵を持つ、server 本人だと分かった

**用語：Finished とは**<br>
送り合った値が、途中で書き換えられていないことを確かめる文字列

> **server**　手順 7 / 11　Finished
>
> server が Finished を、green_keyで暗号化して client に見せる
>
> 作り方：<br>
> 確認の値 = green_key（server用） + ClientHello から CertificateVerify までの全部の値<br>
> Finished = 確認の値を、green_keyで暗号化
>
> `53b8dd52…3ee80bd3`

> > **client**　手順 7 / 11　Finished
> >
> > 確かめ方：届いた値をgreen_keyで復号して出てきた確認の値と、client が同じ式で計算した確認の値が同じか
> >
> > `[確かめる]`
> >
> > 結果：同じだった。送り合った値は、書き換えられていない

**用語：blue_key とは**<br>
「会話」を暗号化する共通鍵

> **server**　手順 8 / 11　blue_key
>
> 2人がそれぞれの画面で、同じ blue_key を作る

> > **client**　手順 8 / 11　blue_key
> >
> > 作り方：<br>
> > blue_key（server用） = 共通鍵 + ClientHello から server の Finished までの全部の値 + 「server用」の文字<br>
> > blue_key（client用） = 共通鍵 + ClientHello から server の Finished までの全部の値 + 「client用」の文字
> >
> > `[作る]`
> >
> > blue_key（server用）<br>`(値)`
> >
> > blue_key（client用）<br>`(値)`

---

## 手順 9

> > **client**　手順 9 / 11　Finished
> >
> > client が Finished を、green_keyで暗号化して server に見せる
> >
> > 作り方：<br>
> > 確認の値 = green_key（client用） + ClientHello から server の Finished までの全部の値<br>
> > Finished = 確認の値を、green_keyで暗号化
> >
> > `[作る]`
> >
> > `994d23f4…b22378c5`
> >
> > この値を server に送ってください　`[コピー]`

---

## 手順 10

**用語：チケットとは**<br>
一度握手した相手だと示す値

> **server**　手順 10 / 11　NewSessionTicket
>
> server がチケットを、blue_keyで暗号化して client に渡す
>
> 作り方：<br>
> NewSessionTicket = 乱数で作ったチケットを、blue_keyで暗号化
>
> `15fce3b1…ca38ef04`

> > **client**　手順 10 / 11　NewSessionTicket
> >
> > 確かめ方：届いた値をblue_keyで復号して、チケットが出てくるか
> >
> > `[確かめる]`
> >
> > 結果：チケットだった。これで握手は終わり

---

## 手順 11

> > **client**　手順 11 / 11　Application Data
> >
> > これで通信が確立した！ようやく会話をblue_keyで暗号・復号し、送り合うことができる
> >
> > 送るとき：会話の文を、blue_keyで暗号化する
> >
> > 届いたとき：届いた値をblue_keyで復号する

> > **client**　今何が食べたい？
> >
> > `e4c71cef…026adf5e`
> >
> > この値を server に送ってください　`[コピー]`

> **server**　手順 11 / 11　Application Data
>
> `5f766780…c7c1e1b9`
>
> 食べられないけど、選ぶなら熱々のラーメン！そっちは何が食べたい？
