# 牌スキャン · HaiScan

写真から手牌を読み取り、日本の四人打ち・三人打ち麻雀の役、符、翻、支払い点数を計算します。写真の処理は端末内で完結します。

**[最新版をダウンロード](https://github.com/Milix-M/HaiScan/releases/latest)**

Android ではリリースの Assets から APK を開いてインストールしてください。以前の署名済み配布版をお使いの場合は上書き更新できます。

## 使い方

Android 8 以降向け。Android System WebView は最新版を推奨します。HaiScan.html はインストール不要の単体版です。

- 四麻・三麻を選択し、鳴きとカンを先に登録します。
- 白い手牌を暗い背景に一列に並べ、最後にアガリ牌を置いて撮影します。
- 「歪み補正」で自動検出された枠の四隅を調整します。列が弓なりの場合は「中央の反り」で枠を合わせ、補正後のプレビューを確認してから「読み取る」を押します。画像分類モデルによる推定のため、牌の字体、向きや影で誤認識が生じます。全牌を確認し、間違いはタップで修正してください。
- 自風・場風・ロンまたはツモ・リーチ・ドラ枚数などを指定します。赤と抜き北は自動加算です。三麻では二萬〜八萬とチーは使えません。ツモ損なしは不在の子の分を折半し各自百点単位で切り上げます。供託、包、天和、地和には未対応です。

## ビルド

同梱の assets から python3 standalone.py で単体版を生成できます。APK は Linux で bash build.sh を実行します。Java 21、Python 3、zip、openssl、環境変数 SDK の下に android-15/（Android Build Tools 35.0.0）、android-35/android.jar、ecj.jar（Eclipse 3.38.0）が必要です。初回はホームに署名鍵とパスワードを生成します。配布版の秘密鍵は同梱していないため、自分の鍵でビルドした APK を入れるには配布版を先にアンインストールしてください。

npm ci の後、node bundle.cjs で点数計算ライブラリ、node tiles.mjs で牌画像を再生成できます。npm test は /usr/bin/chromium で画像入力と計算を確認します。合成画像を用いたテストで、実機・実牌は未検証です。

点数計算は @kobalab/majiang-core (MIT、assets/license.txt) に手入力ドラ・抜き北の加算を追加。牌画像は FluffyStuff / riichi-mahjong-tiles (CC0) を使用しています。

## 読み取りの調整

写真に写る枚数を選択し、緑枠を絵柄の面に合わせます。離した牌がある場合は「隙間を除く」をオンにして、各組の枚数と境界線を確認します。写真の下に判定結果が表示されるのでタップで修正してください。13枚のときは＋でアガリ牌を追加します。

端末内の分類モデルは自作の合成パターン、同梱の見本、Camerash/mahjong-dataset（MIT、assets/license.txt）で学習しました。

学習用データを /tmp/mahjong-dataset-master に展開し、PyTorch CPU、OpenCV、NumPy で train.py、tune.py の順に実行します。配布モデルは同梱済みです。RaesakAce/riichi_mahjong_tiles の cropped_images は検証のみに使用し、同梱していません。PHOTOS に検証画像のディレクトリを指定すると npm test で実物の切り抜きを合成した13枚の手牌もテストできます。端末のカメラと実際の卓での精度は未検証です。
