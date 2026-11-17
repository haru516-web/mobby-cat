# Codex 依頼：アニメ用スプライトシートの最終仕上げ（不具合シートの作り直し）

猫のアニメ素材（`app/assets/cat-act` 1,604枚＋`app/assets/cat-roll` 270枚＝全1,874シート、各8コマ）を、Claude が全数チェックした。**縁のハロ、半透明のもや、毛の穴・欠け、切り抜き残り、点ゴミ**が残っている素材がある。自動補正では直りきらなかった（ragdoll-fall のように毛が透明に抜けているものは、補正では戻せない）ので、**作り直し（再生成）で確実に直してほしい**。

## 目視で確認できた不具合（必ず直す）

| シート | 症状 |
|---|---|
| `donskoy-fall` | 猫の周りにクリーム色の太いハロが全8コマに付いている |
| `ragdoll-fall` | 顔・耳の毛が透明に抜けて穴・欠けになっている（コマ2〜7） |
| ピンクの猫のシート（`pyonpyon-fall` と思われる。`pyonpyon-angry` も確認） | 耳・顔に欠け |
| 雪だるま猫のシート（`yukidaruma-fall` と思われる。`yukidaruma-hiss` も確認） | 胸のあたりにマゼンタ色の切り抜き残り（コマ4） |
| `burmese-cover`、`taiyou-cover` | シート全体にマゼンタ色のもや |
| `napoleon-sleep`、`uruu-sleep`、`tanabata-cover` | 猫の周りに薄いもや |
| `mantan-sleep` | 頭の電池まわりに細かいゴミ・ノイズ |

## 数値診断で怪しいもの（目視して、問題があれば直す）

Claude の自動診断の結果。**取りこぼしも誤検出もある**（毛が白い猫は誤検出しやすい。例：`suffolk-lilac-cover` は見た目は問題なかった）。下の一覧は優先順位の目安で、**全1,874シートを目で見て確認すること**。

### A. ハロ（縁の白・クリーム色のふち）が強い（45枚）
`amayadori-angry`、`amayadori-fall`、`amayadori-peekaboo`、`amayadori-sleep`、`birman-blue-point-angry`、`birman-blue-point-fall`、`birman-blue-point-hiss`、`british-longhair-fall`、`british-longhair-hiss`、`british-longhair-sleep`、`chausie-fall`、`denchigire-angry`、`denchigire-fall`、`denchigire-peekaboo`、`denchigire-sleep`、`donskoy-fall`、`exotic-shorthair-cream-cover`、`highland-fold-angry`、`highland-fold-fall`、`himalayan-cover`、`hodohodo-cover`、`japanese-bobtail-red-white-cover`、`javanese-cover`、`maine-coon-silver-tabby-fall`、`munchkin-fall`、`norwegian-forest-angry`、`norwegian-forest-fall`、`norwegian-forest-peekaboo`、`ocicat-silver-hiss`、`oriental-longhair-hiss`、`ragdoll-angry`、`ragdoll-fall`、`ragdoll-peekaboo`、`sabi-neko-hiss`、`scottish-fold-angry`、`scottish-fold-fall`、`scottish-fold-peekaboo`、`selkirk-rex-cover`、`shachou-cover`、`shachou-hiss`、`siamese-blue-point-cover`、`siberian-blue-cover`、`suffolk-lilac-cover`、`yukidaruma-cover`、`yukidaruma-hiss`

### B. 半透明のもや（猫の周りのうっすらしたにじみ）が強い（54枚）
`american-curl-blue-white-angry`、`american-curl-blue-white-fall`、`american-curl-blue-white-peekaboo`、`american-curl-blue-white-sleep`、`american-curl-red-tabby-angry`、`american-curl-red-tabby-fall`、`american-curl-red-tabby-peekaboo`、`american-curl-red-tabby-sleep`、`aotsuki-cover`、`asian-ticked-tabby-cover`、`burmese-cover`、`cornish-rex-angry`、`cornish-rex-peekaboo`、`cornish-rex-sleep`、`cymric-angry`、`cymric-fall`、`devon-rex-cover`、`egyptian-mau-bronze-angry`、`egyptian-mau-bronze-fall`、`egyptian-mau-bronze-peekaboo`、`egyptian-mau-bronze-sleep`、`egyptian-mau-cover`、`highlander-cover`、`kikan-cover`、`mantan-cover`、`mekong-bobtail-angry`、`mekong-bobtail-fall`、`mekong-bobtail-peekaboo`、`mekong-bobtail-sleep`、`napoleon-angry`、`napoleon-fall`、`napoleon-peekaboo`、`napoleon-sleep`、`nekonohi-angry`、`nekonohi-cover`、`nekonohi-fall`、`nekonohi-peekaboo`、`ragamuffin-cream-white-sleep`、`shikaku-angry`、`shikaku-fall`、`shikaku-peekaboo`、`taiyou-angry`、`taiyou-cover`、`taiyou-fall`、`taiyou-peekaboo`、`taiyou-sleep`、`tanabata-cover`、`turkish-van-cream-cover`、`turkish-van-cream-sleep`、`uruu-angry`、`uruu-fall`、`uruu-peekaboo`、`uruu-sleep`、`uyu-mobby-cover`

### C. 穴・欠けの疑いが強い（45枚）
`amayadori-angry`、`bishonure-angry`、`bishonure-cover`、`bishonure-fall`、`bishonure-hiss`、`bishonure-peekaboo`、`british-golden-shaded-fall`、`burmese-cover`、`country-03-fall`、`country-50-cover`、`denchigire-fall`、`gorogoro-fall`、`havana-brown-fall`、`hisashiburi-fall`、`hodohodo-fall`、`karelian-bobtail-fall`、`kijishiro-fall`、`kikan-angry`、`maine-coon-silver-tabby-peekaboo`、`napoleon-fall`、`norwegian-forest-black-white-fall`、`nyannyan-fall`、`ocicat-fall`、`oiwai-angry`、`oiwai-cover`、`oiwai-fall`、`oiwai-peekaboo`、`oiwai-sleep`、`omatsuri-fall`、`pyonpyon-angry`、`pyonpyon-fall`、`ragamuffin-cream-white-fall`、`sanbiki-angry`、`sanbiki-fall`、`sanbiki-peekaboo`、`taiyou-cover`、`tanjoubi-fall`、`tonkinese-champagne-mink-fall`、`toumei-fall`、`ukrainian-levkoy-cover`、`usotsuki-fall`、`yofukashi-angry`、`yofukashi-fall`、`yofukashi-peekaboo`、`yukidaruma-fall`

## 検査の指標（参考）

- ハロ：`node tools/audit-sprite-alpha.mjs <出力フォルダ>`（既存ツール）。`haloMax` が 0.3 を超えるものが A。
- もや：8コマそれぞれで、alpha が 3〜60 の画素が1コマの面積に占める割合。0.3 超が B（0.1 前後までは毛の自然な半透明のこともある）。
- 穴・欠け：透明な隙間を閉じる処理（半径7px）で埋まる面積の割合。脚の間の自然な隙間も拾うので精度は低い。上位45枚が C。
- 4コマ目以降が全面の肉球になる `*-cover` は、コマの端まで絵が来るのは仕様なので、端が切れていても不具合ではない。

## シートの仕様（変えない）

- WebP、アルファ付き。**cat-act は 768×384**（4列×2行、1コマ 192×192）、**cat-roll は 1024×512**（1コマ 256×256）。コマ順は左上から右へ、次の行へ（0〜7）。
- 動き・8コマの順番・コマごとのポーズ・猫の大きさと位置は、**今のシートのまま**。
- ファイル名・置き場所も同じ。

## やってほしいこと

1. 全シートを目視確認する（ホームの床の色 `#b5702e` と、マゼンタ `#ff00ff` の2種類の背景に重ねて見る。ffmpeg の overlay で合成できる）。不具合があるものを洗い出す。
2. **方法A（優先）**：今のシートの絵はそのまま、1コマずつ取り出して、背景除去（rembg の isnet/u2net、SAM 系など）で切り抜き直す。縁の2〜3pxは、すぐ内側の毛の色に寄せて（デコンタミ）、白っぽいふち・色かぶりを消す。毛のふわふわした縁は 1〜2px の自然なぼかしにとどめる。孤立した点ゴミは消す。
3. 毛が透明に抜けているもの（`ragdoll-fall` など）は、切り抜き直しでは戻らない。**方法B**：元の猫画像（`app/src/data/catalog.ts` の画像）から、同じ動き・同じ構図で、**背景が完全に透明な**シートを描き直す。背景色の霞・影・光のにじみは入れない。
4. 8コマを同じ並びに戻して、WebP（quality 90 前後）で書き出す。

## 絶対に守ること

- 猫のまわりに、白・ベージュ・マゼンタ・色かぶりの縁、半透明のもや、点ゴミが**残らない**こと。
- 体（毛・耳・しっぽ・足・アクセサリー）を**削らない**こと。白・クリーム色の猫は、体まで透明にしてしまいやすい。
- 猫のデザイン（顔・毛色・模様・お腹の十字キーとボタン・アクセサリー）を**変えない**こと。8コマが重複したり、空コマになったりしないこと（前回の監査で全シート8コマ別フレーム・空コマなしを確認済み。その状態を保つ）。
- 実在する猫の名前・画像だけを使う（`app/src/data/catalog.ts` の id と名前）。
- ほかの素材・コードは触らない。ビルド（EAS Build、`expo run` など）はしない。

## 確認のしかた（完了条件）

1. 直したシートごとに、床色とマゼンタの両方に重ねた画像を作り、目で見て、ハロ・穴・もや・ゴミがないことを確認する。
2. 全1,874シートを、再度、上記の指標で走査し、A・B・C の一覧の素材が改善していること、新たな不具合を作っていないことを確認する。
3. 影の位置の表を作り直す：

```bash
node tools/build-cat-feet.mjs
```

4. `cd app && npx tsc --noEmit` が通ること。

## ブランチ

`codex/sprite-final-fix`（`main` の `84236528` から切ってある）。**作業ツリーは Codex が作る**：

```bash
git -C D:/mobby-cat worktree add D:/mobby-cat/.worktrees/sprite-final-fix codex/sprite-final-fix
```

作業は **`D:/mobby-cat/.worktrees/sprite-final-fix` の中だけ**で行う（`D:/mobby-cat` のルートは使わない）。コミットは、素材（`app/assets/cat-act/…`、`app/assets/cat-roll/…`）と `app/src/data/catFeet.json` だけ。完了したら、直したシートの一覧と、直せなかったシートがあればその理由を報告する。
