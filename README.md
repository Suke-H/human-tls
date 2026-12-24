# human-tls

TLS1.3のプロトコルを使って会話をしよう！なツール

- SNSでの会話は皆に見られるし、プライベートなやり取りであっても運用側に監視されてるかも
- 現実での会話なんて、誰かに傍受されているかもわからない

これを使って暗号化された文字を伝達し合うことで、盗聴や改ざんにおびえずに安心して会話ができる！   
という体の、TLS体験ツールです

![安全じゃないチャットが、TLSで安全になる](docs/images/intro.png)

## 実施方法

```sh
npm ci

# client側の実行
npm run client

# server側の実行
npm run server
```

危険な（？）チャットツールや口頭での会話上であっても、安全に「通信確立」と「暗号化された会話」が楽しめます。

- それぞれがクライアントまたはサーバー役になり、本ツールを立ち上げます
- 最初は公開鍵などの必要な情報を、チャットや口頭でうまいこと伝達し合って、通信確立させる必要があります（たったの10ステップ）
- そのあとは、チャットや口頭など、どんな場面でも暗号化された安全な会話が可能に



## 大まかな流れ

- クライアントとサーバーの二者がいる
- 「握手」によって共通鍵を作成（blue_keyと呼ぶことにする）
   - クライアント->サーバー（ClientHello）、サーバー->クライアント（ServerHello、証明書、署名、Finished）、クライアント->サーバー（Finished）と通信していく
   - お互いのFinishedを確認できたら、「通信確立」
- blue_keyを用いて会話の暗号・復号化を行い、安全に会話する

## デモ

TLS1.3は、握手自体も暗号化する共通鍵（green_keyと呼ぶことにする）を使うのが特徴

### 1. client の番：ClientHello

client が公開鍵を作り、server に渡す。

![ClientHello を作って送る](docs/images/turn1_client.png)

### 2. server の番：ServerHello、証明書、署名、Finished

- server が公開鍵を client に渡す。これによって、お互いが green_key（握手を暗号化する共通鍵）を作成できる
- 証明書と署名を渡すことで、Serverの本人確認も行う
- server が Finished（送り合った値が、途中で書き換えられていないことを確かめる文字列）を client に渡す
- 最後に、お互いがblue_key（会話を暗号化する共通鍵）を作成できる

![届いた5個の値を確かめて、green_key と blue_key を作る](docs/images/turn2_client.png)

### 3. client の番：Finished

client も Finished を server に渡す。これで通信確立！

![Finished を作って送る](docs/images/turn3_client.png)

### 4. 会話

blue_keyを使って、お互いに暗号・復号により会話

![会話の文を暗号化して送り、届いた文を復号する](docs/images/turn4_client.png)

## 参考

- [RFC 9846: TLS 1.3](https://www.rfc-editor.org/rfc/rfc9846.html)
- [IPA TLS暗号設定ガイドライン](https://www.ipa.go.jp/security/crypto/guideline/gmcbt80000005ufv-att/ipa-cryptrec-gl-3001-3.1.1.pdf)
