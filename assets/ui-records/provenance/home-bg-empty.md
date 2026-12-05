# にゃこモビー ホーム背景3種

組み込みの ImageGen（画像生成・編集）を使用。提灯の座敷をスタイル・構図参照に各案を生成し、初稿を参照して描き直した。既存の秋の縁側と桜の神社は比較画像で筆致、彩度、質感、描き込みを確認するために使用した。

3枚とも生成原画と仕上がりは 859 × 1831 px。既存6枚の室内外ホーム背景 WebP のうち5枚と同寸で、lantern のみ 858 × 1830 px。奥の接地点を境に画像の上下をそれぞれ Lanczos で縦に調整し、RGB の不透明な WebP（品質92）に書き出した。

top は完成画像の上端から接地点までの距離を画像の高さで割った値。行は上端を 0 とし、境界がぼけている箇所では影を除いた接点を目視で読んだ（±2 px 程度）。

| ファイル | 寸法 | 測定箇所 | top | SHA-256 |
| --- | --- | --- | --- | --- |
| room-home-morning.webp | 859 × 1831 px | 青い花器の床との接点 | 約 750/1831（0.4096、40.96%） | 29eeecdb4e6c8fe9e83b099590af809ea6125a780c5cbc68dc17f4dd4f0a42e2 |
| room-home-moon.webp | 859 × 1831 px | 奥の敷居・巾木と床の境界（吊り提灯のため） | 約 750/1831（0.4096、40.96%） | 36ce329a4177bf9a5780ef2941f9819db0f1e3498cc67a1a90f2c458d1f756f5 |
| room-home-snow.webp | 859 × 1831 px | 火鉢と行灯の足のうち低い床との接点 | 約 750/1831（0.4096、40.96%） | d3383c4d81ec884c3a166b2bef0e80ead2d50357dec35cc8fae42fd3eff3c752 |

## 制作指示と仕上げ

共通の制作指示は、日本の木造建築を丸みのある形、筆致の残る木目、柔らかい光で描き、画面上端12%は暗い木部、右端22%の高さ8〜26%は無地に近い面、見せ場は高さ12〜40%に収めること。奥の接地点を41%に置き、高さ42%より下と下18%は明るく静かな床を続ける。人物や人影、動物、文字、ロゴ、肉球模様、余分な装飾を描かない。

- 朝の座敷（morning）は青みのある白い朝日がにじむ障子、青い花器、淡い畳。 採用原画は 9f1dda5b-19ce-47fd-bd3a-9b485e2fb464。原画の接地点を約 787 px から約 750 px に調整。高さ42〜82%の床の平均グレースケール値は 186/255。
- 月夜の縁側（moon）は群青の夜空に浮かぶ青白い満月、外のススキ、軒下に吊るした橙の提灯、明るい木の床。 採用原画は 82a3ffec-166a-4ca8-81ac-4c5b4746a541。原画の接地点を約 770 px から約 750 px に調整。高さ42〜82%の床の平均グレースケール値は 150/255。
- 雪見の座敷（snow）は雪をかぶった松と石の庭、橙の炭火が見える丸い火鉢、紙の行灯、明るい畳。 採用原画は 4ed8ef59-c6d0-4fe6-9a52-1c155f83af71。原画の接地点を約 823 px から約 750 px に調整。高さ42〜82%の床の平均グレースケール値は 170/255。

## 確認画像

with-ui 3枚は 375 × 812 px（1 px = 1 pt 相当）の静止画モック。中央を基準に cover で表示し、既存 UI 素材でヘッダー、右上の丸ボタン2つ、予告カード、タブバーを重ねた。予告の文言と猫の配置は確認用の固定サンプル。

各モックに共通の6匹は catalog.ts の russian-blue、scottish-fold-white、american-shorthair-brown-tabby、mike-neko、british-black、maine-coon-red-tabby。app/assets/cats の対応素材の透明余白を除いて配置した。

compare.png は新3枚と既存の lantern、engawa、shrine の全画面比較。

## 採用原画の生成プロンプト

以下の共通文に各案の個別文を続け、対応する初稿を参照画像として編集した。

**共通**

Create a redesigned 859×1831 full-bleed game wallpaper. Attached artwork is a reference for painted finish, rounded cozy forms, and camera only; replace its reference decorations and architecture details. ABSOLUTELY REMOVE ALL paw print graphics, curtains, noren, logos or symbols, pink blossoms, trees inside the room, bonsai, teapots, cushions, shelves and excess ornaments. No lettering, humans, silhouettes, animals, overlays or mock UI. Each wallpaper must depict distinct Japanese architecture and light, painted with rich subtle wood grain, soft shading, tactile warmth. The final image layout is mandatory: details in y=12–40%, plain panel in rightmost 22% at y=8–26%, horizontal floor contact at y=41%, empty uninterrupted mid-light floor from y=42% all the way to the bottom. No foreground props or markings.

**morning**

Rebuild virtually all wall details. In x=3–76%, y=13–37%, create two wide closed pale paper shoji with layered translucent blue-white sun glow and a very subtle leafy diffuse shadow, matte finish. Plain cedar columns and powder blue-gray plaster on right blank 22%. A tiny matte blue vase on the back floor plane y=41% is the only accessory. Floor beige straw with cool blue morning bounce, no patchy gold light. Quiet charcoal-brown crossbeam y=0–12%.

**moon**

Rebuild the wall details. In x=3–70%, y=13–39%, a wide OPEN silhouetted wood engawa bay with a large pale blue full moon, richly painted indigo sky, and a few bronze susuki grasses. Single tangerine round lantern inside at x=64%, y=22%. At x=78–100% use continuous plain smoky indigo plaster, no posts within it above y=26%. Cool dark brown and indigo timber at top. Mid-light warm pale amber boards with diffused cool blue bounce, soft stable light for cat sprites.

**snow**

Rebuild the wall details. Big picture window x=4–70%, at y=13–35%, showing garden full of snow, a few heavily snow-laden pine branches and low white stone, slate blue-gray outdoors. At x=12–42% place exactly two compact rounded props on rear edge of the floor: glowing coals in a deep ceramic hibachi and one warm amber paper andon; bottom of their legs y=41%. Rightmost 22% plain warm muted umber plaster. Across y=0–12% quiet dark timber. Mid-light straw tatami with broad warm lamp illumination.
