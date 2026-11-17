# Codex 依頼プロンプト（レア度のバッジ、ひらく前の共通シルエット、ひらく演出の画像）

出会いの画面を作り直した。候補は、ひらくまで誰か分からない（どの子も同じシルエット）。気になる子をタップしてひらくと、ふるえて・光って・正体が出る演出がある。そのための画像と、候補に付けるレア度のバッジを作る。どれも、いまは代わりの絵で動いている（コードは、画像が登録されると自動で切り替わる。**コードは変えなくてよい**）。

ブランチ `codex/deai-reveal`（`feature/account-server` から分岐。作成済み）。**worktree はあなた（Codex）が作る**。作業フォルダは **`D:\mobby-cat\.worktrees\deai-reveal`**。

```bash
git -C D:/mobby-cat worktree add D:/mobby-cat/.worktrees/deai-reveal codex/deai-reveal
```

そのフォルダの中だけで作業し、`D:\mobby-cat` 本体や他のブランチ・worktree は触らず、ブランチも切り替えない。

**コード（`app/src`, `App.tsx`, `app/app.json`）は変更しない。** 画像と `app/assets/ui/manifest.json`、`assets/ui-records/provenance/` の更新だけ（`app/src/ui/uiAssets.ts` は `tools/build-ui-registry.ps1` で再生成する。既存の項目の並びだけが変わる差分が出るなら、追加・差し替えた項目の行だけ手で直してもよい）。既存素材と同じ built-in image_gen、同じビジュアルルール（`docs/codex/CODEX_PROMPT.md` の「ビジュアルルール」）を守る。

## 参照

- 出会いの画面の背景：`app/assets/ui/bg/room-deai-full.png`。候補のカード：`panel/card-white.png`。
- いまのバッジ：`badge/rarity-normal.png`、`badge/rarity-rare.png`、`badge/rarity-legend.png`、`badge/travel-cat.png`（無地の板に、コードで「ノーマル」などの文字を書いている）。
- いまの共通シルエット：`cat/silhouette-locked.png`（ホームの予告カードでも使う。**これは変えない**）。
- 色：クリーム `#FFF8F0`、こげ茶 `#4A3B32`、オレンジ `#F08A5D`〜`#F28B20`、金 `#E5A23B`、青（レア）`#2F5DA8` 系、薄紫（限定）`#E1D4FF`。

## 1. レア度のバッジ（新規・必須）

候補のカードの上と、ひらく演出の名前の上に出す、小さなバッジ。**このバッジだけは、文字も画像に描く**（読みやすさと見た目のため。固定の言葉なので、焼き込んでよい）。

| ファイル | 文字 | 雰囲気 |
|---|---|---|
| `badge/label-normal.png` | ノーマル | クリームの板に、こげ茶の文字。いちばん控えめ |
| `badge/label-rare.png` | レア | 青系の板に、白い文字。小さなきらめき1つ |
| `badge/label-legend.png` | でんせつ | 金の板に、白い文字。きらめき2つ、少し光る |
| `badge/label-world.png` | 世界 | 薄紫の板に、地球か飛行機の小さな印と、文字 |

- 4つとも、同じ大きさ・同じ形（角の丸い横長の札、またはリボン）。大きさ 240×80px（表示は 66×22pt）。文字は太い丸ゴシック（アプリの M PLUS Rounded 1c に近いもの）で、22pt で読めること。
- **9slice にしない**（文字があるので伸ばさない）。manifest の `slice` は付けない。
- 透過PNG。いまの `badge/rarity-*.png` と `badge/travel-cat.png` は、ほかの場所でも使うので、**消さずに残す**（新しいファイル名で作る）。

## 2. `deai/mystery-cat.png`（新規・必須）

- まだひらいていない候補を、どれも同じ絵で見せる。「中に誰かいる。ひらきたい」と思える絵。たとえば、ふわっとした布をかぶった猫（耳の形だけ分かる）、リボンのかかった箱から耳とシッポがのぞく、など。**特定の猫種や柄が分からないこと**。
- こげ茶〜オレンジの、やわらかい色。`cat/silhouette-locked.png` と同じくらいの大きさと存在感。
- 大きさ 512×512px（表示は最大 240pt）。透過PNG。

## 3. ひらく演出の画像（新規・必須）

演出の流れ：暗くなる → 真ん中の共通シルエットが3回ふるえる → 光の輪が広がり、きらめきと肉球が飛ぶ → 猫がはずんで出る → 後ろで光がゆっくり回る（レア以上は、きらめきが2回）。

### `deai/reveal-rays.png`
- 猫の後ろで、ゆっくり回る光の筋（放射状の光、12〜16本）。中心が明るく、外へ消える。白〜金。回転して見えるよう、上下左右がつり合った形。
- 1024×1024px（表示は約 480pt）。透過PNG。

### `deai/reveal-burst.png`
- 正体が出る瞬間に、一気に広がる光の輪（やわらかいリング＋中心の光）。白〜クリーム、ふちに薄い金。
- 768×768px。透過PNG。

### `deai/reveal-dim.png`
- 演出の後ろの暗幕。いまの `bg/overlay-dim.png` は灰色で、暗くならずに白っぽくかすむ。夜のような、こげ茶〜紺の深い色で、真ん中がわずかに明るい（スポットライトのような）もの。不透明度は全体で 70〜80%。
- 1179×2556px（画面全体に引き伸ばす）。透過PNG。

## 確認

- `assets/ui-records/previews/` に、次の確認画像を作る。
  - 4種のバッジを、`panel/card-white.png` の上に、22pt の高さで並べたもの。
  - 出会いの画面（`room-deai-full` の上）に、カード6枚（3×2）を並べ、2枚がひらいた猫（`app/assets/cats/` のどれか）、4枚が `mystery-cat` のもの。
  - 演出の3場面：暗幕の上の `mystery-cat`／`reveal-burst` が広がった瞬間／猫の後ろに `reveal-rays`。

## 記録と完了

- `manifest.json` の該当項目に、`prompt`、`method`、`processing`、`sha256`、`bytes`（バッジ以外で伸ばすものがあれば `slice`）を記録する。`assets/ui-records/provenance/` に理由と作り方を書く。
- 完了したら `git push origin codex/deai-reveal` まで行い、作ったファイル名を報告する。
