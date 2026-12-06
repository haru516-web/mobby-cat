# 季節ホームグッズ（クリスマス／お正月）制作記録

## 作成方法

- 6点を組み合わせずに ImageGen built-in で個別生成。背景は既存の `room-home-lantern.webp`、`room-home-snow.webp`、`room-home-moon.webp`、`room-home-engawa.webp`、グッズは既存の `cat-tower*.webp` と `cat-bed*.webp` を画風・縮尺・視点の参照にした。
- 生成指示は下表に要約。新規背景2枚には人物・実在の猫・文字を描いていない（お正月の背景には小さな招き猫の置物を含む）。
- FFmpeg 8 系の `libwebp` で出力。全画像を Lanczos で指定寸法にし、quality 90 / compression level 6 で保存。背景は不透明な `yuv420p`、グッズはアルファを保持した `yuva420p`。
- 確認画像は既存背景、グッズ画像、`catalog.ts` 登録済み猫の `cat-roll` / `cat-act` スプライトを使い FFmpeg で合成。合成スクリプトと作業用フレームは最終コミットから除外。

## 6点の記録

| ファイル | ImageGen 出力（PNG） | 指示・参照要約 | 加工後寸法 | bytes | sha256 |
|---|---|---|---:|---:|---|
| `app/assets/ui/bg/room-home-xmas.webp` | `exec-5ebbe52a-08a7-4681-a579-49deb2d59773.png` / 1,833,315 bytes / `ec67a963035d3e48370bbdb794a081b972794a1d7d8a529d20f2f2ccba5847e3` | 冬夜の和室、雪庭、赤金リボン・松ぼっくり・ヒイラギのリース・小さな木のツリー・壁の電飾。青白い雪明かりと橙の行灯。既存 `lantern` / `snow` / `moon` の画風参照。上端を暗く、右上を空け、飾りは奥壁、床は明るく無地。 | 859×1831 | 133,062 | `5eb9f0814867e84346d865b54a2e3e84449bc93fcce6ef48de69d6f277789698` |
| `app/assets/ui/bg/room-home-newyear.webp` | `exec-e36c5983-f4fc-4fb1-8481-47b0e108e3bf.png` / 1,815,758 bytes / `8fa2bdc4ada293811114daaff3a693565e25f383bd469068723a0e5566ba755f` | 元日の朝の和室。金色の朝日、鏡餅、松竹梅、羽子板、しめ縄と紅白水引、小さな招き猫。既存 `lantern` / `engawa` と生成済みXmas背景を質感参照に使用。上端と右上を静かにし、飾りは奥壁、床は明るく空ける。 | 859×1831 | 134,196 | `97210e8fddd067ec44fd8f63ebbb89f24f1cc1a1c89df54129d144ac54ed9ce4` |
| `app/assets/goods/cat-tower-xmas.webp` | `exec-302c42c9-18dd-4f19-aaa3-7ca53dec6ca2.png` / 1,822,621 bytes / `e6002c7a853573c0fcc759e6cb981e6eb298eb46dc0adb957189295c96a06b4c` | 既存 `cat-tower.webp` / `cat-tower-06.webp` を参照。木製3段タワーに深緑・赤のふかふか台、モミ枝・赤い実、金のベルと星、白い雪縁、頂上に金の星。中央の広い台を猫用に空ける。 | 900×1400、透過 | 298,650 | `d3ebf205a6a05871534aa33eeac86f67c0625af493ca48eefb6e2006618670b3` |
| `app/assets/goods/cat-tower-newyear.webp` | `exec-a8abb189-2f67-48d6-8e8a-6ed3e58473c2.png` / 2,087,824 bytes / `bb4034d7da0f0f157c9c610d31550b9f3667d8b3738484a62fc03b5f4389685e` | 既存 `cat-tower.webp` / `cat-tower-05.webp` / `cat-tower-06.webp` を参照。朱・白の台、しめ縄と紅白水引、金の鈴、松葉、頂上に鏡餅と橙。上から2番目の広い台を猫用に空ける。 | 900×1400、透過 | 349,582 | `c23c505c20985678ae7cfaae86cdbf127e7861c483531e716ad453d140650642` |
| `app/assets/goods/cat-bed-xmas.webp` | `exec-787e95a0-8820-481e-a7e8-7002f51fafb0.png` / 2,230,660 bytes / `b4ff00b451668f01561a58832d153c5bf8f9c0a43e03b30ecd9be984beb734c0` | 既存 `cat-bed.webp` / `cat-bed-03.webp` を参照。赤いふかふかの低いベッド、白いサンタ帽風の毛縁、外側に緑のリボンと金のベル。中央の寝面は空ける。 | 640×360、透過 | 59,354 | `f6d7863a492a1dc58b4f2a6f5b2687749e5369bba0c2559c7684d3a8a0d8d5fa` |
| `app/assets/goods/cat-bed-newyear.webp` | `exec-25b84577-926d-4436-918a-5931285bf2b4.png` / 2,321,357 bytes / `041e00f849cb7b2ab75abc812dedaceee881b94598a898786a7ea3a7b36447aa` | 既存 `cat-bed.webp` / `cat-bed-04.webp` を参照。紅白のふかふかベッドに金の縁と水引、前縁に梅の刺繍。中央の寝面は空ける。 | 640×360、透過 | 59,894 | `83cbf8c408b96a4bc34fad6be21cb07c65efd1ae62ca819c7c5e08226e55df34` |

## 座標と背景 top

- `room-home-xmas.webp`：奥壁と床の境目を約 y=780/1831 と測定。報告する `top` は **0.43**。
- `room-home-newyear.webp`：奥壁と床の境目を約 y=780/1831 と測定。報告する `top` は **0.43**。
- `cat-tower-xmas`：上から2番目の広い緑の台の猫足元中心 `x=0.40, y=0.375`（元素材の y=0.355 から +0.020）。
- `cat-tower-newyear`：上から2番目の広い白い台の猫足元中心 `x=0.40, y=0.355`。
- `spots.json` 末尾に追加：`cat-bed-xmas`、`cat-bed-newyear`。両方 `x=0.50, y=0.70, scale=0.92, acts=["sleep","roll"], z="front"`。既存21キーの内容は比較し、変更がないことを確認。

## 確認画像

| ファイル | 内容 | 寸法 | bytes | sha256 |
|---|---|---:|---:|---|
| `docs/ui-reference/home-goods-seasonal/seasonal-sheet.webp` | シリーズ別に背景・タワー・ベッドを並べ、元タワー・元ベッドと比較 | 1760×1360 | 172,984 | `bc1037e509af86c6918afe939167b7a9bbe2586fe8d0bf303392d393ae98c290` |
| `docs/ui-reference/home-goods-seasonal/spots-seasonal.webp` | 2タワー・2ベッドに、登録済み猫のごろごろ1コマと鼻ちょうちん睡眠1コマを合成 | 1280×2160 | 187,948 | `babb402f7a39c4bbfbaccb27eac4f59e342b0cb38eba8d1b025b1da5c81cde78` |
| `docs/ui-reference/home-goods-seasonal/home-preview-xmas.webp` | Xmas背景・グッズと、図鑑登録猫4匹のホーム完成イメージ | 1125×2436 | 248,114 | `64d4b515ec015b8c788455bfe431d11653e9d35b4942adab1786097e8f594114` |
| `docs/ui-reference/home-goods-seasonal/home-preview-newyear.webp` | お正月背景・グッズと、図鑑登録猫4匹のホーム完成イメージ | 1125×2436 | 253,090 | `3f46e1d88d0439b625b4b71784c88ae9ce81157ccc6d17d6fb6cd0b9ce2a1a67` |
| `docs/ui-reference/home-goods-seasonal/cross-check.webp` | `lantern` / `moon` / `engawa` に両シリーズのタワーとベッドを配置 | 1125×1624 | 322,830 | `b427ebf89510e604f84e7a4dd54715e848b68e563791b1f05d04c1eab134fd66` |

## 目視と形式の確認

- 背景2枚は859×1831・不透明。上12%は暗い梁、右上は無地に近く、奥の飾りは y=12〜43% に収め、42%以降は広い明るい床にした。
- グッズ4枚は指定寸法・透過WebP。明るい `#FFF8F0` と暗い `#11182B` の背景に合成し、縁の白黒にじみ、足元の影、遊ぶ面を確認。視認できるにじみはない。
- 全10枚の既存背景に両シリーズのタワー・ベッドと猫を一時合成して配置を確認。確認用シートと合成スクリプトは作業後に削除し、納品画像には含めない。
- 2シリーズの色・モチーフをそれぞれ赤緑金雪白／朱白金に揃え、3点を並べて確認。新規背景に実在の猫・文字は描いていない。
- 全6素材の合計は **1,034,738 bytes**。背景は各600KB以下、グッズは各400KB以下。
- `home-preview` は指定の1125×2436。上部ヘッダーと下部タブの範囲を空けた。
- ビルドと開発サーバーは依頼どおり実行していない。

## 未達事項

なし。
