# Codex 依頼：ホームに置くグッズの画像素材（このプロンプトだけで完結）

## 目的

猫アプリ「にゃこモビー」（Expo / React Native）のホーム画面は、部屋の背景画像の上に猫を並べている。今回、**背景にキャットタワーなどのグッズを置けるようにする**。猫はグッズの「遊ぶ場所」に乗り、既存の**ごろごろなどの動き**をその場所で見せる。

あなたの担当は **グッズの画像素材と、遊ぶ場所の座標データを作ること**。アプリのコードは変えない（組み込みは別担当）。

## 作業の場所

- リポジトリの `codex/home-goods-assets` ブランチで作業する（`main` から分岐済み。ローカルに無ければ `git fetch origin` して `origin/codex/home-goods-assets` を使う）。
- 専用の worktree を作り、**その中だけ**で作業する。リポジトリ本体のフォルダと他のブランチは変更せず、ブランチも切り替えない。
  ```bash
  git worktree add ../mobby-cat-worktrees/home-goods-assets codex/home-goods-assets
  ```
  （ブランチがまだローカルに無い場合は `git worktree add -b codex/home-goods-assets ../mobby-cat-worktrees/home-goods-assets origin/codex/home-goods-assets`）
- ビルド（EAS / Xcode / `expo run`）と開発サーバーは実行しない。
- 完了したら `codex/home-goods-assets` にコミットする。**push はしない。main にも触らない。**
- 以下のパスは、すべてリポジトリのルートからの相対パス。

## 参照（リポジトリ内、必ず見る）

- 部屋の背景7種：`app/assets/ui/bg/room-home-*.webp` と `room-home-full.png`（登録は `app/src/data/homeBg.ts`）。**どの背景に置いても浮かない**絵柄・光・影にする。7枚すべてに重ねて確認する。
- 猫の絵：`app/assets/cats/*.webp`（1枚が正方形のセル）。ごろごろ等のスプライトシートは `app/src/data/catRoll.ts`、`app/src/data/catAct.ts` が参照している（4列×2行、8コマ）。**猫のセルの大きさと、猫が実際に占める大きさを測って**、グッズの縮尺を決める。
- 今のホームの猫の置き方（読むだけ）：`app/src/features/home/HomeScreen.tsx`、`app/src/ui/homeLayout.ts`。足元の基準：`app/src/data/catFeet.ts`。
- 色とビジュアルルール：`docs/codex/CODEX_PROMPT.md` の「ビジュアルルール」。絵柄の見本：`docs/ui-reference/`。あたたかいゲームのイラスト調。

## 作るグッズ（`app/assets/goods/`、すべて WebP・背景透過）

横から少し見下ろした角度（背景の部屋と同じ視点）の1枚絵。猫は描かない。文字・ロゴは焼き込まない。

| id | 名前 | 寸法(px) | 内容 |
|---|---|---:|---|
| `cat-tower` | キャットタワー | 900×1400 | 3段＋最上段のハンモック。麻縄の柱、ふかふかの台、小さな家の穴。主役。猫が乗れる台が3〜4か所はっきり分かる |
| `scratcher` | 爪とぎ | 480×480 | 麻縄を巻いた柱型、または段ボールの爪とぎ |
| `cardboard-box` | ダンボール | 640×520 | 口の開いた箱。猫が中に入って遊べる |
| `cat-bed` | ねこベッド | 640×360 | 丸いふかふかのベッド。猫が丸くなれる |
| `cushion` | 座布団 | 560×280 | 和風の座布団。和室の背景に合う |
| `cat-house` | ねこハウス | 720×640 | 小さな木の家（入口の穴と屋根）。屋根の上にも乗れる |

- 縮尺：猫がタワーの台に立ったとき、大きすぎ・小さすぎにならない。台の幅は猫1匹が余裕を持って乗れる程度。
- 影：足元に薄い接地の影を絵の中に含める。**画像の下辺中央を、置く位置の基準にできる**ように、下の余白を最小にそろえる。
- 透過の縁に白や黒のふち（にじみ）を残さない。暗い背景と明るい背景の両方で確認する。
- 1枚 400KB 以下、全部で 2.5MB 以下が目安。

## 遊ぶ場所の座標データ（`app/assets/goods/spots.json`）

各グッズの**画像の左上を (0,0)、右下を (1,1) とした割合**で書く。

```json
{
  "cat-tower": {
    "image": "cat-tower.webp",
    "width": 900,
    "height": 1400,
    "spots": [
      { "id": "top", "x": 0.5, "y": 0.18, "scale": 0.9, "acts": ["roll", "sleep"], "z": "front", "note": "最上段のハンモック" }
    ]
  }
}
```

- `x`, `y`：猫の**足元の中心**（影の中心）が来る点。
- `scale`：その場所に立つ猫の大きさの倍率（ホームの標準の猫に対して。高い所・奥は小さくしてよい。0.6〜1.2）。
- `acts`：その場所で再生してよい動き。`roll`（ごろごろ）、`sleep`、ほかは `app/src/data/catAct.ts` の種類から選ぶ。**狭い場所では、動きが台からはみ出さないものだけにする。**迷ったら `["roll"]`。
- `z`：`front`（猫を前に）か `behind`（猫がグッズの奥にいる）。ダンボール・ねこハウスの中に入る場所は `behind` にして、**手前の壁だけを描いた別画像**（`cardboard-box-front.webp`、`cat-house-front.webp`。同じ寸法・同じ位置で、ほかは透過。重ねると元の絵になる）を作る。
- 遊ぶ場所は1グッズ1〜4か所。キャットタワーは3〜4か所（最上段、中段、下の段、家の穴など）。
- 猫の絵（`app/assets/cats/*.webp`）を実際に重ねて、足元が台に自然に乗ることを確認して座標を決める。

## 確認画像（`docs/ui-reference/home-goods/`）

猫は描き直さず、実物の絵（`app/assets/cats/*.webp` と、ごろごろスプライトの1コマ）を使う。猫は `app/src/data/catalog.ts` にいる**実在の猫だけ**（モックの猫は使わない）。

1. `goods-sheet.webp`：全グッズの一覧（白地とダーク地の2段）。
2. `tower-spots.webp`：キャットタワーの全地点に猫を乗せた図（ごろごろの1コマを使う地点も1つ入れる）。
3. `home-preview-<bg>.webp`：1125×2436px（375×812pt の3倍）。背景 `lantern` `engawa` `shrine`（`app/assets/ui/bg/room-home-<bg>.webp`）の3枚に、タワー・ベッド・ダンボールなどを置いた完成イメージ。猫は3〜4匹。上のヘッダー帯（約60pt）と下のタブ（約80pt）の場所は空ける（作らない）。

## 守ること

- 追加してよいのは、`app/assets/goods/`、上の確認画像、`assets/ui-records/provenance/home-goods.md`、このプロンプトの写し（`docs/codex/HOME_GOODS_ASSETS_PROMPT.md`）だけ。**アプリのコード、`app/assets/ui/`、`manifest.json`、`uiAssets.ts`、既存の文書は変更しない。**
- 合成用のスクリプトと中間ファイルはコミットに含めない。

## 記録と完了

- `assets/ui-records/provenance/home-goods.md` に、各画像の作り方（生成の指示、加工、寸法、バイト数、sha256）を書く。
- 自分で全画像を開いて確認する：寸法、透過、縁のにじみ、7つの背景での見え方、足元の位置と影、`spots.json` の座標が絵と合っていること、`front` 画像の重ね合わせ。
- 作ったファイル、確認した内容、条件を満たせなかった点を報告する。
