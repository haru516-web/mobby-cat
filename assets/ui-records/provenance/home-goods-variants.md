# Home goods variants provenance

## 対象と作成方法

作業ブランチ: codex/home-goods-variants
担当: 新規グッズ15点、遊ぶ場所の座標、指定された確認画像。

組み込み image_gen を使い、商品ごとに1枚ずつ新規生成した。各画像に透明背景を指定した。共通指示は「暖かい日本の猫ゲーム向け、柔らかな写実寄り3Dゲームイラスト、触感が伝わる布・木・麻縄、丸い縁、左上からの柔らかい光、下側の薄い接地影、少し見下ろした正面斜め視点。全体を中央に置き、輪郭を切らない。猫・部屋・文字・ロゴ・透かしを含めない」。生成時の画像参照入力は使わず、既存素材の画風・構図・縮尺を目視して文章で指定した。

前回参照として指定された docs/codex/HOME_GOODS_ASSETS_PROMPT.md は、作業ブランチと origin/codex/home-goods-assets のどちらにも存在しなかった。後者にあった HOME_ASSETS_PROMPT.md はホームUI画像向けの別依頼だったため、商品の仕様は本ブランチの HOME_GOODS_VARIANTS_PROMPT.md と既存グッズ3点を基準にした。

生成PNGを作業用フォルダへコピーし、FFmpeg の Lanczos スケーリングで指定寸法に整えてから libwebp (quality 84, yuva420p) でWebP化した。背景の合成や既存グッズへの上書きはしていない。作業用PNG・合成用ファイルはコミット対象に含めない。

## 画像ごとの生成指示と検査値

| ファイル | 個別の生成指示 | 寸法 | bytes | SHA-256 |
|---|---|---:|---:|---|
| app/assets/goods/cat-tower-02.webp | 白木と生成り木、麻縄、ミルク色のクッション、下段の小さなハウス。 | 900×1400 | 266260 | 68C99021A906CBEB8AA5AE435D58B694BAFAAF2C64070AF98D6A31524C1065A4 |
| app/assets/goods/cat-tower-03.webp | 桜色の柔らかい台、上から2段目に花びら、控えめな桜飾り。 | 900×1400 | 239266 | E5C816582CC2E9FDD2760428276333CD30785D5CF925F313AFAD04C96B42C82E |
| app/assets/goods/cat-tower-04.webp | 紺色のベルベット、金の小さな星刺繍、三日月飾り。 | 900×1400 | 203170 | 3728F4821779AF9F012F9389D0E96477F7C840CF8C2A9F5050404EF575A8917B |
| app/assets/goods/cat-tower-05.webp | 朱色・金・黒の和風仕上げ、座布団風の広い台、小さな提灯飾り。 | 900×1400 | 186244 | 59C6AA0E0DB06CC5781F21687C83F7EAE6A373A8A25F0E52192FAA3D8B4710A4 |
| app/assets/goods/cat-tower-06.webp | 木の枝風の柱、緑のクッション、控えめな葉飾り。 | 900×1400 | 218292 | E4BABFEB493106CC724E78E433FDF7B524992124520EDE904454EC1D5760101F |
| app/assets/goods/cushion-02.webp | 藍色の和風座布団、細かく織り込んだ麻の葉模様、四隅の房。 | 560×280 | 50188 | F1BACDEE3C71474FC8C6EAF159539401136FF7DD8353DD08C110C1AA493B62FD |
| app/assets/goods/cushion-03.webp | こげ茶とクリームの大きな市松模様、四隅の房。 | 560×280 | 31616 | 9C8468B125A55F36B2E0F3A2EE178BAE0623CB13C6FE9DCB06BCAE44F1C55548 |
| app/assets/goods/cushion-04.webp | 紅白の祝い配色、金の房と細い金の縁取り。 | 560×280 | 40518 | 2F05B2D11E96BE217DBBF92255A4459ACBD42E54B6C4024F48B85F74780FE485 |
| app/assets/goods/cushion-05.webp | 水色と生成りの青海波模様、四隅の房。 | 560×280 | 54820 | 4C77B78732A882C2271101DDDEC6515D5D1753E1E40BA3B3CD3881506E9F7AAE |
| app/assets/goods/cushion-06.webp | 薄紫の生地に、白・薄桃・金の梅の刺繍。 | 560×280 | 40228 | 04BC161E1E7C54156FC9D3F0C70B963D2C4CD6E02C82AC703E3E770E598DF31E |
| app/assets/goods/cat-bed-02.webp | クリーム色の丸い大判クッション、低い縁と広い寝面。 | 640×360 | 48776 | C20C635AB6D9F48EE70E3E1C39D063231368C8A43562C82A0ABB81EB67F3EBA3 |
| app/assets/goods/cat-bed-03.webp | ミルクティー色の長い毛足の縁と滑らかな内側クッション。 | 640×360 | 59016 | 7912C1068C6E7331A32DA0070684E0A0E50772A54EB2EC96553CF43130017C62 |
| app/assets/goods/cat-bed-04.webp | ピンクの低いベッド、小さな苺飾り、縁に種のステッチ。 | 640×360 | 56602 | 55A47A2A7026D78290B94D23CC26768E80D3F4558B1F386D91D03B242982A462 |
| app/assets/goods/cat-bed-05.webp | 低い編みかごと、内側の広いクリーム色クッション。 | 640×360 | 46390 | 40D582080A86C6F3F4FEBE447202086ECB379C7A65874AD7C4203A265DB0D0C0 |
| app/assets/goods/cat-bed-06.webp | 紺色の寝面に小さな金の星と三日月を刺繍。 | 640×360 | 31970 | D3361D7B392E4CE32B43CCE18A2B3A4A3613CC9A5E2FACEF8C9127E67C9CDCA1 |

新規15点の合計は1,573,356 bytes。全画像が400 KB未満で、合計5 MB未満。全画像のデコード形式はアルファ付き yuva420p。

## 遊ぶ場所

spots.json の既存6キーは変更せず、新規キー15個を末尾に追加した。

- cat-tower-02〜06: すべて x=0.40, y=0.355, scale=0.76, acts=[roll,sleep], z=front。上から2段目の広い台の手前縁に足元が来るよう揃えた。
- cushion-02〜06: すべて x=0.50, y=0.79, scale=0.88, acts=[sleep,roll], z=front。既存 cushion と同じ値。
- cat-bed-02〜06: すべて x=0.50, y=0.70, scale=0.92, acts=[sleep,roll], z=front。既存 cat-bed と同じ値。

追加キー: cat-tower-02, cat-tower-03, cat-tower-04, cat-tower-05, cat-tower-06, cushion-02, cushion-03, cushion-04, cushion-05, cushion-06, cat-bed-02, cat-bed-03, cat-bed-04, cat-bed-05, cat-bed-06。

## 確認画像

- docs/ui-reference/home-goods-variants/variants-sheet.webp — 元の3点と新しい15点をクリーム色・濃色の背景で一覧化。各セルに名前とIDを表示。
- docs/ui-reference/home-goods-variants/spots-tower.webp — タワー5種それぞれに、ごろごろ姿勢と鼻ちょうちん睡眠姿勢を重ねた。
- docs/ui-reference/home-goods-variants/spots-cushion.webp — 座布団5種の同じ2姿勢。
- docs/ui-reference/home-goods-variants/spots-bed.webp — ベッド5種の同じ2姿勢。
- docs/ui-reference/home-goods-variants/home-preview-moon.webp — moon背景、星空タワー・麻の葉座布団・星空ベッド。
- docs/ui-reference/home-goods-variants/home-preview-snow.webp — snow背景、白木タワー・青海波座布団・かごベッド。
- docs/ui-reference/home-goods-variants/home-preview-engawa.webp — engawa背景、和風タワー・梅座布団・もこもこベッド。

座標確認には catalog.ts に載る実在猫 British Shorthair、Scottish Fold、Siamese Seal Point の既存 roll / sleep スプライトを使った。画面プレビューは各背景に3匹を配置し、1125×2436pxで出力した。ヘッダー上部60ptと下部タブ80ptの範囲にはグッズ・猫を置いていない。

全15画像を開いて、寸法・透過・接地影・色柄の見分けやすさを確認した。variants-sheet.webp で明るい面と暗い面の両方に重ねて縁のにじみを確認し、spots各画像で座標と足元を確認した。3背景のプレビューも開いて見た。


## 静的確認

app の npm run lint と npx tsc --noEmit はどちらも成功した。npm ci は package-lock.json に @emnapi/core と @emnapi/runtime の記録がないため失敗したので、lockfile を変更しない npm install --package-lock=false --ignore-scripts で依存関係を一時導入して確認した。確認後、app/node_modules と合成用の中間ファイルを削除した。EAS / Xcode / expo run のビルドと開発サーバーは実行していない。