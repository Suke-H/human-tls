# client の画面の全チャット

左が server、右（字下げ）が client。長い値は途中を `…` で省き、作るたびに変わる値は `(値)` と書く。

---

## 手順 1

> > **client**　手順 1 / 14　ClientHello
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

> > **client**　手順 1 / 14　ClientHello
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

## 手順 2 から 9

server の手順 2 から 9 が左に並ぶ。6個の値を貼ると、それぞれのすぐ下に client の返事が入る。

> **server**　手順 2 / 14　ServerHello
>
> server の公開鍵を client に渡す
>
> `02000056…8747491b`

> > **client**　手順 2 / 14　ServerHello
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

> **server**　手順 3 / 14　green_key
>
> 2人がそれぞれの画面で、同じ green_key を作る

> > **client**　手順 3 / 14　green_key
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

> **server**　手順 4 / 14　EncryptedExtensions
>
> 「証明書に入れるのは、公開鍵だけ」という server からの連絡を、green_keyで暗号化した文字列
>
> `9ca56b34…929ee5ab`

> > **client**　手順 4 / 14　EncryptedExtensions
> >
> > 確かめ方：届いた値をgreen_keyで復号して、「証明書に入れるのは、公開鍵だけ」という連絡が出てくるか
> >
> > `[確かめる]`
> >
> > 結果：出てきた。証明書には、公開鍵だけを入れて送り合う

**用語：署名とは**<br>
証明書の持ち主であることを確かめる文字列。証明書の秘密鍵で作り、証明書の公開鍵で確かめる

出典：[RFC 8446（TLS 1.3）](https://www.rfc-editor.org/rfc/rfc8446.html) 4.4.3 節（画面には出さない）

> **server**　手順 5 / 14　CertificateRequest
>
> 「client も証明書を見せて」という server からの頼みを、green_keyで暗号化した文字列
>
> `32f73d8b…e5d54a4e`

> > **client**　手順 5 / 14　CertificateRequest
> >
> > 確かめ方：届いた値をgreen_keyで復号して、「client も証明書を見せて」という頼みが出てくるか
> >
> > `[確かめる]`
> >
> > 結果：出てきた。後で client の証明書を見せる

> **server**　手順 6 / 14　Certificate
>
> server の証明書の公開鍵を、green_keyで暗号化して client に見せる
>
> `4bb4d76b…f7586982`

> > **client**　手順 6 / 14　Certificate
> >
> > 確かめ方：届いた値をgreen_keyで復号して、証明書の公開鍵を取り出す
> >
> > `[確かめる]`
> >
> > 結果：取り出せた
> >
> > server の「自分の証明書の公開鍵」と確認してください。
> >
> > `16ad45ed…b001eb8b`
> >
> > `[同じ]` `[違う]`

> **server**　手順 7 / 14　CertificateVerify
>
> server が署名を、green_keyで暗号化して見せる
>
> `32b2affb…cf1bbbd9`

> > **client**　手順 7 / 14　CertificateVerify
> >
> > 確かめ方：届いた値をgreen_keyで復号して、出てきた署名を server の証明書の公開鍵で確かめる
> >
> > `[確かめる]`
> >
> > 結果：正しい署名だった。証明書の秘密鍵を持つ、server 本人だと分かった

> **server**　手順 8 / 14　Finished
>
> 送り合った値が、途中で書き換えられていないことを確かめる文字列。server が、ClientHello から CertificateVerify までの全部の値から計算し、green_keyで暗号化したもの
>
> `5c0831e0…93595ba8`

> > **client**　手順 8 / 14　Finished
> >
> > 確かめ方：届いた値をgreen_keyで復号して、client の画面で計算した値と同じか
> >
> > `[確かめる]`
> >
> > 結果：同じ値だった。送り合った値は、書き換えられていない

**用語：blue_key とは**<br>
「会話」を暗号化する共通鍵

> **server**　手順 9 / 14　blue_key
>
> 2人がそれぞれの画面で、同じ blue_key を作る

> > **client**　手順 9 / 14　blue_key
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

## 手順 10 から 12

> > **client**　手順 10 / 14　Certificate
> >
> > client の証明書の秘密鍵と公開鍵を作る
> >
> > 作り方：<br>
> > client の証明書の秘密鍵 = 乱数<br>
> > client の証明書の公開鍵 = Ed25519(client の証明書の秘密鍵)
> >
> > `[作る]`
> >
> > 自分の証明書の秘密鍵。相手に送らない<br>`(値)`
> >
> > 自分の証明書の公開鍵<br>`267a05bc…50efb486`

> > **client**　手順 10 / 14　Certificate
> >
> > client の証明書の公開鍵を、green_keyで暗号化して server に見せる
> >
> > 作り方：<br>
> > Certificate = HEX(暗号化(green_key, client の証明書の公開鍵))
> >
> > `[作る]`
> >
> > `4dc26bb0…1b24c45e`

> > **client**　手順 11 / 14　CertificateVerify
> >
> > client が署名を、green_keyで暗号化して見せる
> >
> > 作り方：<br>
> > CertificateVerify = HEX(暗号化(green_key, 署名(証明書の秘密鍵, ClientHello から client の Certificate までの全部の値)))
> >
> > `[作る]`
> >
> > `48ee3c13…36e4dad5`

> > **client**　手順 12 / 14　Finished
> >
> > 送り合った値が、途中で書き換えられていないことを確かめる文字列。client が、ClientHello から client の CertificateVerify までの全部の値から計算し、green_keyで暗号化したもの
> >
> > 作り方：<br>
> > Finished = HEX(暗号化(green_key, ClientHello から client の CertificateVerify までの全部の値から計算した値))
> >
> > `[作る]`
> >
> > `8229ea83…f53c7723`
> >
> > 3個の値を server に送ってください　`[まとめてコピー]`

---

## 手順 13

**用語：チケットとは**<br>
一度握手した相手だと示す値

> **server**　手順 13 / 14　NewSessionTicket
>
> server がチケットを、blue_keyで暗号化して client に渡す
>
> `15fce3b1…ca38ef04`

> > **client**　手順 13 / 14　NewSessionTicket
> >
> > 確かめ方：届いた値をblue_keyで復号して、チケットが出てくるか
> >
> > `[確かめる]`
> >
> > 結果：チケットだった。これで握手は終わり

---

## 手順 14

> > **client**　手順 14 / 14　Application Data
> >
> > これで通信が確立した！ようやく会話をblue_keyで暗号・復号し、送り合うことができる
> >
> > 送るとき：HEX(暗号化(blue_key, 会話の文))
> >
> > 届いたとき：届いた値をblue_keyで復号する

> > **client**　今何が食べたい？
> >
> > `e4c71cef…026adf5e`
> >
> > この値を server に送ってください　`[コピー]`

> **server**　手順 14 / 14　Application Data
>
> `5f766780…c7c1e1b9`
>
> 食べられないけど、選ぶなら熱々のラーメン！そっちは何が食べたい？
