# ショップタブ素材の生成・確認記録

- ブランチ: codex/shop-tab-assets
- 生成方法: built-in image_gen。各素材を独立して新規生成し、生成画像への参照入力は使用していない。
- 共通仕上げ: PNGで指定寸法へリサイズし、透過素材は生成アルファを保持。ファイルごとの処理は以下に記録。
- 一覧・確認画像: docs/ui-reference/shop-tab-assets/assets-alpha-check.png、shop-screen-preview.png、nav-states-preview.png。
- 参照確認: icon/nav-mansion.png、navbtn/home-on.png、navbtn/home-off.png、panel/card-cream.png、button/primary-orange.png、icon/ticket-paw.png、bg/screen-zukan.png、bg/overlay-dim.png と商品バリエーション一覧。
- 目視確認: 透過素材を明るいクリーム背景と暗いスレート背景に合成し、白黒の縁にじみを確認。ナビ5種は選択中・非選択の両方を比較。
- 生成素材は文字・数字・猫なし。確認用画面画像にある文字や値段は、一覧画像を作る工程でコードから重ねたサンプル。

## 素材ごとの記録

### icon/nav-shop.png

- 生成指示: Create one isolated production game navigation icon: a small woven Japanese shopping basket with two furoshiki parcels, one muted orange with a simple cream paw seal and one pale cream, a rounded handle, warm wood, softly sculpted painted detail, compact clear silhouette at about 26 pt. Truly transparent outside the icon; no text, letters, numerals, logo, watermark, animal, cat, or UI.
- 寸法: 200×200 px
- サイズ: 84240 bytes
- SHA-256: a05d17205b52a2f0213ef7662bb135170e048e6c2d2efba5b31f2e96ad51b331
- 透過: transparent
- 処理: Resize to 200x200 with HighQualityBicubic and preserve RGBA alpha; scale visible art 1.08x around canvas center to match nav-mansion apparent height; no matte.

### bg/screen-shop.png

- 生成指示: Create a full-bleed 1179x2556 portrait background for a warm Japanese variety shop: honey-wood beams, a blank cream and vermilion noren and a paper lantern near the top; softly blurred shelves at the far sides; keep the central and lower area quiet, pale cream and light wood with faint grain for UI cards and text; subtle wood floor at bottom. Bright, calm, softly painted, low contrast below the top. Opaque; no words, numbers, signage, logo, watermark, cat, people, animals, UI, buttons, or icons.
- 寸法: 1179×2556 px
- サイズ: 877014 bytes
- SHA-256: fdd2ec016d587dae130e429eafd316437c62ebd05eca7043f8ae9cc0c5929d09
- 透過: opaque
- 処理: HighQualityBicubic resize to 1179x2556, then adaptive 256-color palette conversion without dithering and save as opaque 8-bit indexed PNG to meet the 1.5 MB cap.

### panel/card-shop.png

- 生成指示: Create one wide low 1080x300 blank cream Japanese paper product-card frame for a cozy game. Rounded warm wooden edge, subtle paper grain, fine upper-left highlight, soft contact shadow, tiny restrained paw or floral ornaments only at the far ends; leave the large center clear for product image, text and price. Transparent outside; no text, letters, numbers, cat, logo, or watermark.
- 寸法: 1080×300 px
- サイズ: 383914 bytes
- SHA-256: 594cd55f2aa017cd5420fd52e64dbb4627d5fbb89f3b600ca7193cd99d20d68e
- 透過: transparent
- 処理: HighQualityBicubic fit to 1080x300, preserve generated RGBA transparency, clean alpha with no added matte.
- 9-slice: top 50, right 120, bottom 50, left 120 px
- 安全領域 content: x=120, y=45, w=840, h=210 px

### panel/card-shop-owned.png

- 生成指示: Create the matching 1080x300 owned-state version of the blank cream Japanese paper product-card frame: same low wide rounded silhouette and warm wooden edge, add only a very subtle gold and soft green accent with a tiny flower highlight; keep the large center clear. Transparent outside; no text, letters, numbers, cat, logo, or watermark.
- 寸法: 1080×300 px
- サイズ: 340580 bytes
- SHA-256: 5a7e5b59cfc9fb54357b5eaa92da4b215beef6b27166087daf775a7f89c391ee
- 透過: transparent
- 処理: HighQualityBicubic fit to 1080x300, preserve generated RGBA transparency, clean alpha with no added matte.
- 9-slice: top 50, right 120, bottom 50, left 120 px
- 安全領域 content: x=120, y=45, w=840, h=210 px

### panel/shop-thumb-plate.png

- 生成指示: Create one isolated 240x240 square display tray for small shop item art: softly rounded shallow honey-wood tray with a pale neutral center, enough contrast for both pale wood and navy merchandise, upper-left light and a small soft contact shadow. Transparent outside; no text, letters, numbers, cat, logo, or watermark.
- 寸法: 240×240 px
- サイズ: 56321 bytes
- SHA-256: fe9ed996acb0e949af042cab9581b0f534862b7f8c6f0c51a7cd81c581648f83
- 透過: transparent
- 処理: HighQualityBicubic fit to 240x240, preserve generated RGBA transparency and clean edge; no matte.

### icon/shop-cat-all.png

- 生成指示: Create one isolated 150x150 transparent category icon: a small warm cream Japanese paper shopping bag with orange handles, a clear brown paw motif and a few gold sparkles. Chunky readable silhouette at 28 to 40 pt, rounded painted game-icon finish, gentle contact shadow; no text, letters, numbers, cat, logo, or watermark.
- 寸法: 150×150 px
- サイズ: 35873 bytes
- SHA-256: f0c46ac38e2f3a0faa8f7cafdde447188d699540cc70b1c774adea3b9a6233f2
- 透過: transparent
- 処理: HighQualityBicubic fit to 150x150 and preserve transparent RGBA alpha; no matte.

### icon/shop-cat-ticket.png

- 生成指示: Create one isolated 150x150 transparent category icon: a single warm cream ticket with a large centered brown paw motif and a restrained gold edge, matching the existing paw-ticket icon family. Bold readable silhouette at small size, soft painted shading and contact shadow; no text, letters, numbers, cat, logo, or watermark.
- 寸法: 150×150 px
- サイズ: 26067 bytes
- SHA-256: 6304af70dc52ab62e44741e38203a8f425c325b2ff79f3778d804bb32fa4843b
- 透過: transparent
- 処理: HighQualityBicubic fit to 150x150 and preserve transparent RGBA alpha; no matte.

### icon/shop-cat-building.png

- 生成指示: Create one isolated 150x150 transparent category icon: a small three-story Japanese wooden mansion with tiled roof, windows and tiny garden, simplified but in the warm detailed game-icon style of nav-mansion. Clear readable silhouette at small size; no text, letters, numbers, cat, logo, or watermark.
- 寸法: 150×150 px
- サイズ: 46127 bytes
- SHA-256: 52f6f2459235075947279ed8723cf3648cb8a828ddc359954c30bab802abfa95
- 透過: transparent
- 処理: HighQualityBicubic fit to 150x150 and preserve transparent RGBA alpha; no matte.

### icon/shop-cat-tower.png

- 生成指示: Create one isolated 150x150 transparent category icon: a compact warm cream and honey-wood multi-level cat tower with fabric perches, rope posts and a small corrugated scratching pad at its base, matching the home-goods family. Chunky readable shape; no cat, text, letters, numbers, logo, or watermark.
- 寸法: 150×150 px
- サイズ: 36585 bytes
- SHA-256: a0421698285f1cfa47db2d0da3a1b29c5c0c48dd19b6766ed2df1ab86e08d537
- 透過: transparent
- 処理: HighQualityBicubic fit to 150x150 and preserve transparent RGBA alpha; no matte.

### icon/shop-cat-bed.png

- 生成指示: Create one isolated 150x150 transparent category icon: a soft round cream cat bed beside a small folded navy cushion with a simple gold paw mark, cozy stitched fabric and warm trim, readable at small size. No cat, text, letters, numbers, logo, or watermark.
- 寸法: 150×150 px
- サイズ: 28955 bytes
- SHA-256: 0315fa0f57d61b4a3a4451a0d046b33cce47f37484f46d1a6fae26f8407bcf49
- 透過: transparent
- 処理: HighQualityBicubic fit to 150x150 and preserve transparent RGBA alpha; no matte.

### icon/shop-ticket-1.png

- 生成指示: Create one isolated 150x150 transparent shop product icon: one warm cream paw-print adoption ticket, angled slightly, with a small gold sparkle; bold friendly silhouette, soft painted paper and gold edge. No text, letters, numerals, cat, logo, or watermark.
- 寸法: 150×150 px
- サイズ: 28347 bytes
- SHA-256: 2d8ed7852fd254af3d67d8459dcec089f3c17f18fc694f2482046512a5810119
- 透過: transparent
- 処理: HighQualityBicubic fit to 150x150 and preserve transparent RGBA alpha; no matte.

### icon/shop-ticket-6.png

- 生成指示: Create one isolated 150x150 transparent shop product icon: six cream paw-print adoption tickets fanned clearly as a bundle with a small orange-gold ribbon and restrained sparkle, suggesting a bundle. No text, letters, numerals, cat, logo, or watermark.
- 寸法: 150×150 px
- サイズ: 31062 bytes
- SHA-256: 8ada465c3e4e31f3d2dc0de6b2cc06cd19db075e4646a29e34b59f41d8eefef4
- 透過: transparent
- 処理: HighQualityBicubic fit to 150x150 and preserve transparent RGBA alpha; no matte.

### icon/shop-building.png

- 生成指示: Create one isolated 150x150 transparent shop product icon: a small three-story Japanese wooden mansion model with tiled roof, tiny garden and warm glowing windows, compact and collectible, matching the existing mansion game icon. No text, letters, numbers, cat, logo, or watermark.
- 寸法: 150×150 px
- サイズ: 41466 bytes
- SHA-256: 19aa50f567b487e10c06b868c9270af69b7897ad4ecdb690007fa9ccbe2b34dc
- 透過: transparent
- 処理: HighQualityBicubic fit to 150x150 and preserve transparent RGBA alpha; no matte.

### brand/shop-banner.png

- 生成指示: Create one isolated transparent 1080x330 shop header sign and eave: a wide warm wooden blank signboard beneath a Japanese tiled shop roof, cream and vermilion striped noren below, soft shadow fading naturally at the lower edge. Keep the signboard blank and broad for code-rendered title. No text, letters, numbers, cat, logo, people, or watermark.
- 寸法: 1080×330 px
- サイズ: 562137 bytes
- SHA-256: 547a12e2b16beb00c23bad4f7eda80a8ceb93dbba52db7c46862fee4e0830c84
- 透過: transparent
- 処理: HighQualityBicubic fit to 1080x330 and preserve generated RGBA transparency with clean edges; no matte.
- 安全領域 title: x=230, y=150, w=620, h=100 px

### panel/shop-section-ribbon.png

- 生成指示: Create one isolated transparent 1080x120 horizontal pale-cream wood-and-paper section ribbon for a Japanese shop UI. Keep its center broad, light and blank for dark brown heading text; use small paw or flower ornaments only at the ends, softly rounded edge and gentle shadow. No text, letters, numbers, cat, logo, or watermark.
- 寸法: 1080×120 px
- サイズ: 164100 bytes
- SHA-256: b0383a001891a9e688f4f0b40aac1fdb6f688eb02e85a9dfd26d15867361d3da
- 透過: transparent
- 処理: HighQualityBicubic fit to 1080x120, preserve RGBA alpha and clean edge; no matte.
- 9-slice: top 20, right 110, bottom 20, left 110 px
- 安全領域 title: x=150, y=18, w=780, h=84 px

### badge/shop-owned.png

- 生成指示: Create one isolated transparent 240x80 blank horizontal owned-state badge: softly rounded pale green paper plaque, thin warm gold rim, small gold flower or heart at the right; keep the center empty for code-rendered label. Cozy painted game UI style. No text, letters, numbers, cat, logo, or watermark.
- 寸法: 240×80 px
- サイズ: 22970 bytes
- SHA-256: 7923b1cf6cd1cf04d252c41f1ff9818666c7930931ab1fa959a021a4e0ce526f
- 透過: transparent
- 処理: HighQualityBicubic fit to 240x80 and preserve generated RGBA transparency; no matte.
- 安全領域 label: x=14, y=12, w=168, h=56 px

### badge/shop-pick.png

- 生成指示: Create one isolated transparent 240x80 blank horizontal recommendation badge: vivid but warm orange and gold ribbon with soft puffy paper texture, tiny restrained sparkles at the end, center kept blank for a code-rendered label. No text, letters, numbers, cat, logo, or watermark.
- 寸法: 240×80 px
- サイズ: 29312 bytes
- SHA-256: 493b073e2f064a4c5043eed215b8c139d256297180dcef8971a26f94b936fd31
- 透過: transparent
- 処理: HighQualityBicubic fit to 240x80 and preserve generated RGBA transparency; no matte.
- 安全領域 label: x=18, y=12, w=158, h=56 px

### button/price-orange.png

- 生成指示: Create one isolated transparent 330x120 price button matching the warm orange primary-button family: rounded orange paper body, thin gold and ivory bevel, soft downward shadow, a raised gold coin with a simple paw at the left; keep right side wide and blank for price text. No text, letters, numbers, cat, logo, or watermark.
- 寸法: 330×120 px
- サイズ: 70708 bytes
- SHA-256: 43ed281826d25faff0c809e7b7266d0d88d589b4654aa15d62623027b264b4c3
- 透過: transparent
- 処理: HighQualityBicubic fit to 330x120, preserve RGBA alpha and clean edges; no matte.
- 安全領域 price: x=110, y=18, w=200, h=84 px

### button/price-orange-pressed.png

- 生成指示: Create the pressed-state companion for the 330x120 transparent orange price button: same rounded orange body, gold paw coin at left and blank price area at right; slightly lower and darker with compressed bevel to read as pressed. No text, letters, numbers, cat, logo, or watermark.
- 寸法: 330×120 px
- サイズ: 71277 bytes
- SHA-256: f5d7303256ca12d93269f10310758ad84a4373789a6ef1a8b1fc90c372d74915
- 透過: transparent
- 処理: HighQualityBicubic fit to 330x120, preserve RGBA alpha and clean edges; no matte.
- 安全領域 price: x=110, y=18, w=200, h=84 px

### illust/shop-thanks.png

- 生成指示: Create one isolated transparent 600x480 purchase-complete illustration: a cream gift box tied with a warm orange-gold ribbon and a few gentle sparkles, soft painted folds, celebratory but quiet with a small contact shadow. No text, letters, numbers, cat, logo, or watermark.
- 寸法: 600×480 px
- サイズ: 356052 bytes
- SHA-256: ca973dec9078e1c22c5c0ee24ba7cc0684152e3c1d67425a730e53fd48aa8aae
- 透過: transparent
- 処理: HighQualityBicubic fit to 600x480 and preserve RGBA alpha with clean edges; no matte.

### illust/shop-coming-soon.png

- 生成指示: Create one isolated transparent 600x480 preparation-state illustration: a small warmly lit Japanese shop front with wood doors and a cream noren, one hanging blank wooden plaque, cozy roof and soft contact shadow. Keep plaque blank. No text, letters, numbers, cat, people, logo, or watermark.
- 寸法: 600×480 px
- サイズ: 526602 bytes
- SHA-256: 1b4b78b8d4e355e4d96cdcb8b188e1d490bd2363e357d5e5c993b9f93ee68b33
- 透過: transparent
- 処理: HighQualityBicubic fit to 600x480 and preserve RGBA alpha with clean edges; no matte.
