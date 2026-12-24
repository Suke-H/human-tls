# human-tls

TLSのプロトコルを使って会話をしよう！なツール

- SNSでの会話は皆に見られるし、プライベートなやり取りも運用側に監視されてるかも
- 現実での会話も、誰かに傍受されているかも

これを使えば、盗聴や改ざんにおびえずに安心して会話ができる！

## 実施方法

```sh
npm ci

# client側の実行
npm run client

# server側の実行
npm run server
```

最初は必要な情報を相手に伝えることで通信確立させ（とても面倒な11ステップ付き）、そのあとは暗号化された会話を楽しもう。

## デモ

- [デモ](docs/demo.md)

## 参考

- [RFC 9846: TLS 1.3](https://www.rfc-editor.org/rfc/rfc9846.html)
- [IPA TLS暗号設定ガイドライン](https://www.ipa.go.jp/security/crypto/guideline/gmcbt80000005ufv-att/ipa-cryptrec-gl-3001-3.1.1.pdf)
