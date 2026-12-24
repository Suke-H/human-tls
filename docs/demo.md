# デモ


## 1. client の番：ClientHello

client が公開鍵を作り、server に渡す。

![ClientHello を作って送る](images/turn1_client.png)

## 2. server の番：ServerHello から blue_key まで

server が公開鍵を client に渡す。これによって、green_key（握手を暗号化する共通鍵）と blue_key（会話を暗号化する共通鍵）が作れる

証明書と署名も渡す

![届いた6個の値を確かめて、green_key と blue_key を作る](images/turn2_client.png)

## 3. client の番：Certificate から Finished まで

client が証明書と署名を server に渡す。

![Certificate から Finished までの3個の値を作って送る](images/turn3_client.png)

## 4. server の番：NewSessionTicket

server がチケット（一度握手した相手だと示す値）を client に渡す。これで通信確立！

![届いたチケットを確かめる](images/turn4_client.png)

## 5. 会話

blue_keyを使って、お互いに暗号・復号により会話

![会話の文を暗号化して送り、届いた文を復号する](images/turn5_client.png)
