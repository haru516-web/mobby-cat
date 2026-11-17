# Codex 依頼プロンプト（丸ボタン2つ、カメラのズームバー、コレクションの背景）

実機の確認で、見た目がそろっていないところが見つかった。次の画像を作る。どれも、いまは代わりの絵で動いている（コードは、画像が登録されると自動で切り替わる。**コードは変えなくてよい**）。

ブランチ `codex/ui-buttons`（`feature/account-server` から分岐。作成済み）。**worktree はあなた（Codex）が作る**。作業フォルダは **`D:\mobby-cat\.worktrees\ui-buttons`**。

```bash
git -C D:/mobby-cat worktree add D:/mobby-cat/.worktrees/ui-buttons codex/ui-buttons
```

そのフォルダの中だけで作業し、`D:\mobby-cat` 本体や他のブランチ・worktree は触らず、ブランチも切り替えない。

**コード（`app/src`, `App.tsx`, `app/app.json`）は変更しない。** 画像と `app/assets/ui/manifest.json`、`assets/ui-records/provenance/` の更新だけ（`app/src/ui/uiAssets.ts` は `tools/build-ui-registry.ps1` で再生成する。既存の項目の並びだけが変わる差分が出るなら、追加した項目の行だけ手で足してもよい）。既存素材と同じ built-in image_gen、同じビジュアルルール（`docs/codex/CODEX_PROMPT.md` の「ビジュアルルール」）を守る。**文字は焼き込まない**。

## 参照

- 見本の丸ボタン：`app/assets/ui/button/bell-round.png`、`button/login-record-round.png`、`button/camera-round.png`（クリーム色の丸い板に、こげ茶の絵。ふちと影の付け方をそろえる）。
- 色：クリーム `#FFF8F0`、こげ茶 `#4A3B32`、オレンジ `#F08A5D`〜`#F28B20`、金 `#E5A23B`。
- 使う場所：ホーム画面（`app/assets/ui/bg/room-home-full.png` の上）、カメラ（実際のカメラ映像の上）。

## 1. `button/settings-round.png`（新規・必須）

- 見出しの右上（ベルのとなり）に置く、設定のボタン。**歯車**の絵。`bell-round.png` と同じ大きさ・同じ丸い板・同じふちと影。歯車は、こげ茶でやわらかい丸み（歯の先も丸く）。中心に小さな肉球を入れてもよい。
- 透過PNG。大きさは `bell-round.png` と同じ。

## 2. `button/home-cats-round.png`（新規・必須）

- ホームの右上で、`login-record-round.png` の**真上**に縦に並べる、「ホームに出す子をえらぶ」ボタン。2つが同じ仲間に見えること。
- 絵は、ソファや座布団に**猫の顔が2〜3つ並んでいる**もの（「おうちに出す子を選ぶ」が伝わる）。`icon/cat-head.png` の猫の顔の形を使ってよい。
- `login-record-round.png` と同じ大きさ・同じ丸い板・同じふちと影。透過PNG。

## 3. カメラのズームバー（新規・必須）

カメラの画面の右端に、縦に置くズームのバー。上がズーム、下の端が等倍。触る前は薄く（不透明度40%）、触ると濃くなる。どんな映像の上でも見えること。

### `camera/zoom-track.png`
- 縦長のバー。幅 42px × 高さ 660px（表示は 14pt × 220pt）。半透明の白〜クリームの、角の丸い細い溝。下の端に、等倍の印として小さな丸い点を1つ。
- 縦に伸ばす 9slice。`slice`: 上 42 / 下 42（左右 0）。manifest に記録する。

### `camera/zoom-thumb.png`
- バーの上を上下に動かすつまみ。90×90px（表示は 30pt）。白い丸に、オレンジの肉球。軽い影。映像の上で見えること。

## 4. `bg/screen-zukan.png`（作り直し・必須）

- コレクション（旧・図鑑）の画面の背景。いまの絵は、上の3分の1にだけ窓と本棚があり、下の3分の2は薄いベージュがぼやけて広がるだけで、床が途中で終わったように見える。
- 画面の上（見出し・集計・検索の後ろ）から下（猫の一覧の後ろ）まで、**全体がひとつの部屋として自然につながる**絵にする。一覧のパネル（クリーム色の板）が上に乗るので、真ん中から下は、明るく落ち着いた模様の少ない床や壁（床が奥から手前へ続く、または壁に本棚が続く）。
- ホームの部屋（`bg/room-home-full.png`）と同じ家の、別の部屋（本と猫の写真が並ぶ部屋）。同じ大きさ（1179×2556 前後、既存と同じ縦横比）。
- 画面の一番上（時刻の帯・ノッチの裏）にも絵が入るので、上の端まで描く。

## 確認

- `assets/ui-records/previews/` に、次の確認画像を作る。
  - ホームの右上：`home-cats-round` と `login-record-round` を縦に 52pt・間隔 12pt で並べたもの（`room-home-full` の上）。見出しの `bell-round` と `settings-round` を並べたもの。
  - カメラ：明るい映像と暗い映像（写真ならなんでも）の上に、ズームバー（つまみが下・真ん中の2つ）を置いたもの。
  - コレクションの背景に、一覧のパネル（`panel/card-cream.png`）を画面の下 3/4 に重ねたもの。

## 記録と完了

- `manifest.json` の該当項目に、`prompt`、`method`、`processing`、`slice`、`sha256`、`bytes` を記録する。`assets/ui-records/provenance/` に理由と作り方を書く。
- 完了したら `git push origin codex/ui-buttons` まで行い、作ったファイル名と各画像の `slice` の値を報告する。
