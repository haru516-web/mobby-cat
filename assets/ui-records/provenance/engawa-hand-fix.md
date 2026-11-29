# 秋の縁側：おじいさんの手 修正記録

- 実施日：2026-11-29
- ブランチ：`codex/engawa-hand-fix`
- 作業 worktree：`D:\mobby-cat\.worktrees\engawa-hand-fix`

## 変更内容

あごに当てていた手と前腕を取り除き、口元・あご・首・着物の襟の重なりを補いました。白髪、丸眼鏡、伏し目の表情を保ち、ひげや持ち物は追加していません。将棋盤の手と膝の手は残しています。将棋盤、駒、座布団、庭、床、提灯、ほかのコードは変更していません。

## 方法

- 元画像から座標 `(x=520, y=220)`、`305×265 px` の人物周辺を切り出し、組み込み `image_gen` の画像編集で修復案を生成しました。
- 生成画像（`1346×1169 px`）を切り出し寸法に合わせ、元画像の同じ位置へフェザー付きアルファマスクで重ねました。背景全体を生成画像で置き換えていません。
- マスクの非ゼロ範囲は元画像座標で `x=599..742, y=253..409`（両端を含む）です。境目をなじませるため、依頼文の目安範囲から最大7 pxだけ広げています。
- 仕上げは非可逆 WebP quality 96 で保存しました。lossless WebP は約1.62 MBとなるため、500 KB以下の容量目安を優先しています。

### 画像生成プロンプト

```text
Use case: precise-object-edit
Asset type: localized restoration patch for a Japanese mobile game home background illustration
Input images: Image 1 is the edit target, a crop from the existing background.
Primary request: Remove only the elderly man's hand touching his chin and the forearm belonging to that hand. Restore the previously covered lower face (a small natural mouth, chin), neck, and layered kimono collar beneath his face.
Scene/backdrop: The same warm autumn engawa shogi scene shown in Image 1.
Subject: The same elderly Japanese man with swept white hair, round glasses, and a quiet downcast gaze at the shogi board.
Style/medium: Match the existing soft, painterly anime illustration, line weight, shading, texture, and warm lantern light.
Composition/framing: Keep the crop composition and proportions. The shogi board hand stays reaching to pick up a piece; the hand resting on the lap stays as the other hand. Keep these two hands and their existing arms anatomically natural and connected to the shoulders.
Constraints: Edit only the former chin-hand/forearm area and the small amount needed to restore face, neck, and overlapping kimono collars. Preserve the man's identity, glasses, eyes, hair, pose, kimono, sleeves, shogi board, board pieces, lap hand, cushion, lighting, and background. Face remains clean-shaven. Show only the two existing hands: the board hand and lap hand; do not add any hand or object. No beard, no new props, no text, no watermark.
```

## 確認

- 3倍拡大の前後比較を `assets/ui-records/previews/engawa-hand-fix.png` に保存しました。目視で手が左右1本ずつであること、口元・襟が自然なこと、範囲外に目立つ変化がないことを確認しました。
- 出力：859×1831 px、WebP、透過なし、420,172 bytes（元 322,196 bytes）。
- 範囲外の画素比較は、元 WebP と最終 WebP を FFmpeg で RGB にデコードし、マスク範囲 `x=599..742, y=253..409` の外側1,550,221 pxを測定しました。1,422,126 px（91.737%）に少なくとも1チャンネルの差があり、RGB各チャンネルの平均絶対差は `1.4177/255`、最大差は `31/255` でした。差は全画面 WebP 再圧縮によるもので、範囲外への描画・合成はしていません。なお、同じ quality 96 で元画像を修正なしに再エンコードした対照画像でも、範囲外の平均絶対差 `0.9112/255`、最大差 `10/255` が出ます。最終画像と元画像の全体比較では範囲外に目立つ変化は確認できませんでした。
- 元画像 SHA-256：`AB55D351D71E8423F09E124FDD3D65E0C7B043CF6977584AAEB59D8F00A2C27D`
- 修正後 SHA-256：`8C9CA83DFEEDE7A157B6781828A1799F27847901345B71D69FA746DBCF91971D`
- 比較 PNG：1830×843 px（各画像を3倍表示）。

## app 検証

- `npm test`：97 passed、2 failed。両方とも未インストール依存による失敗です。`credits-layout.test.mjs` は `typescript` が見つからず、`licenses.test.mjs` は `@expo-google-fonts/m-plus-rounded-1c` の `package.json` が見つかりません。
- `npx tsc --noEmit`：実行不可。worktree に `app/node_modules` がなく、オフライン実行で `tsc` のキャッシュもありません（`ENOTCACHED`）。
- `npx expo lint`：実行不可。同じく依存がなく、オフライン実行で `expo` のキャッシュもありません（`ENOTCACHED`）。
