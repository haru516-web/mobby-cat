# Codex 依頼プロンプト（ログイン記録のカレンダー台紙と、ホームの予告カード）

次の2か所を、専用の画像アセットにする（今は汎用のパネル画像を流用している）。

1. **ログイン記録のカレンダー台紙**（`LoginRecordScreen`）
2. **ホーム画面の下にある「会えるかもしれないにゃこモビー」の予告カード**（`HomeScreen` の `upcoming`）

ブランチ `codex/calendar-card`（`feature/account-server` から分岐。作成済み）。**worktree はあなた（Codex）が作る**。作業フォルダは **`D:\mobby-cat\.worktrees\calendar-card`**。

```bash
git -C D:/mobby-cat worktree add D:/mobby-cat/.worktrees/calendar-card codex/calendar-card
```

そのフォルダの中だけで作業し、`D:\mobby-cat` 本体や他のブランチ・worktree は触らず、ブランチも切り替えない。

**コード（`app/src`, `App.tsx`, `app/app.json`）は変更しない。** 画像と `app/assets/ui/manifest.json`、`assets/ui-records/provenance/` の更新だけ（`app/src/ui/uiAssets.ts` は `tools/build-ui-registry.ps1` で再生成する。ただし、既存の項目の並びだけが変わる差分が出るので、追加した項目の行だけ手で足してもよい）。9slice の `slice`（上・右・下・左の固定幅）は、`manifest.json` の該当項目に記録する。既存素材と同じ built-in image_gen、同じビジュアルルール（`docs/codex/CODEX_PROMPT.md` の「ビジュアルルール」）を守る。**文字は焼き込まない**（月・曜日・日付・文言はアプリが描く）。

## 参照

- 今のカレンダーの台紙: `app/assets/ui/login/month-frame.png`（1000×900、9slice t150 r90 b90 l90。無地のクリーム色の板に、上に見出し帯があるだけ）。
- 日付のマス: `app/assets/ui/login/cell-empty.png`、`cell-stamped.png`、`cell-today.png`、`cell-bonus.png`（各120×120）。**この4枚は変更しない**。新しい台紙の上に置いて、なじむ質感・色にする。
- 今の予告カード: `app/assets/ui/panel/card-cream.png`（192×192、9slice 64）と、猫を置くくぼみ `panel/photo-well.png`。
- 世界観と色: `docs/ui-reference/` の4枚、`docs/codex/CODEX_PROMPT.md`。クリーム `#FFF8F0`、こげ茶 `#4A3B32`、オレンジ `#F08A5D`〜`#F28B20`、金 `#E5A23B`、薄紫（限定）`#E1D4FF`。

## 1. カレンダーの台紙

### `login/calendar-base.png`（新規・必須）
- 卓上カレンダー、または「月めくりのカレンダー」の台紙。**上辺に、紙をとめる輪（リング）を2〜3個**（金具ではなく、やわらかい丸みのあるぷっくりした輪か、肉球のモチーフの留め具）。輪は台紙の上辺から少し上に出てよい。
- 見出し帯（月の表示用。今の `month-frame` と同じくらいの高さ）を上部に持つ。帯は少し色を変えてよい（オレンジ寄りのクリーム）。**中身は空**（年月はアプリが描く）。
- 台紙のそれ以外の面は、日付のマス（`cell-*`）が並ぶ領域。**7列×最大6行**が、無地で収まること。マスより目立つ模様は入れない。紙の質感は控えめに。
- 9slice で伸ばして使う。大きさ 1000×960、`slice`: 上 190 / 右 90 / 下 90 / 左 90 を目安に（リングと見出し帯が上 190 の固定部分に入るように調整してよい。決めた値を manifest に記録する）。四辺の中央に伸ばしても破綻しない無地の帯を持たせる。
- 透過PNG。外側（角の外・リングの隙間）と落ち影だけ透過。

### `login/calendar-weekbar.png`（新規・必須）
- 曜日（日〜土）の文字を載せる、細い帯。台紙の面より少し濃い、淡いオレンジ寄りのクリーム。**文字は入れない**。
- 横に伸ばす 9slice。大きさ 840×72、`slice`: 左 36 / 右 36（上下は 0）。左右の端はやわらかい丸み。

### 確認（1）
- `cell-empty / cell-stamped / cell-today / cell-bonus` を、7列×5行で台紙に並べた確認画像を作る（`assets/ui-records/previews/` に1枚）。マスの縁と台紙の色がぶつからず、リングが見出しの月の文字と重ならないこと。

## 2. ホームの予告カード

画面の下に、横長で置く（高さ約96〜100pt、幅は画面幅から右のカメラボタンを除いた分）。左に猫のシルエット（または迎え済みの猫）を置くくぼみ、中央に文章（「あしたに出会えるかもしれないレアなにゃこモビー！？」など。文字はアプリが描く）、右に矢印がある。押すと「これから会える猫」の一覧が開く。

### `home/upcoming-card.png`（新規・必須）
- 「予告」「特別な出会い」の気配があるカード。クリーム色の紙に、**淡い金の細い縁取り**と、角にごく小さなきらめき（`opening/sparkle.png` と同じ系統）を1〜2個。控えめに（文字を載せる中央は無地）。
- 左側に、猫を置くくぼみ用の少し沈んだ領域は**作らない**（くぼみは別画像）。カード全体は、中央が無地の横長の板。
- 9slice。大きさ 720×200、`slice`: 上 70 / 右 70 / 下 70 / 左 70。透過PNG。

### `home/upcoming-well.png`（新規・必須）
- 猫（またはシルエット）を置く、正方形のくぼみ。`panel/photo-well.png` と同じ大きさ・同じ使い方（中に猫を置く）。ただし、**淡い薄紫〜金の光のにじみ**があり、「まだ見ぬ猫」の気配が出るもの。中央は猫が見やすい、明るい無地。
- 大きさ 192×192、9slice の `slice`: 上下左右 56。透過PNG。

### `home/upcoming-spark.png`（任意）
- カードの右上に添える、小さな「？」のついたきらめき。64×64、透過PNG。文字ではなく、きらめきの形に「？」の意匠を一体で描く。使わない場合は作らなくてよい。

### 確認（2）
- 実際のカードの寸法（幅 約 290pt、高さ 約 98pt）で、`upcoming-card` + `upcoming-well`（64pt角）+ 猫の画像（`app/assets/cats/` のどれか）+ ダミーの文字を載せた確認画像を作る（`assets/ui-records/previews/`）。背景は `app/assets/ui/bg/room-home-full.png` の上に置く。カードがホームの背景から浮いて見え、文字が読めること。

## 記録と完了

- `manifest.json` の該当項目に、`prompt`、`method`、`processing`、`slice`、`sha256`、`bytes` を記録する。`assets/ui-records/provenance/` に、理由（汎用パネルからの置き換え）と作り方を書く。
- 完了したら `git push origin codex/calendar-card` まで行い、作ったファイル名と各画像の `slice` の値、作らなかった任意の画像（理由つき）を報告する。
