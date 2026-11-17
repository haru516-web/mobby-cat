# Codex 依頼プロンプト（アプリ名ロゴ「にゃっコレ」）

アプリ名を「にゃこモビー」から **「にゃっコレ」** に変える。アプリ名の文字が入っている画像を作り直す。

ブランチ `codex/nyakkore-logo`（`feature/account-server` から分岐。作成済み）。**worktree は Codex が作る**。作業フォルダは **`D:\mobby-cat\.worktrees\nyakkore-logo`**。

作り方（初回だけ。ブランチは作成済みなので `-b` は付けない）:

```bash
git -C D:/mobby-cat worktree add D:/mobby-cat/.worktrees/nyakkore-logo codex/nyakkore-logo
```

作ったら、このフォルダの中だけで作業し、`D:\mobby-cat` 本体や他のブランチ・他の worktree は触らず、ブランチも切り替えない。

**コード（`app/src`, `App.tsx`, `app/app.json`）は変更しない。** 画像と `app/assets/ui/manifest.json`、`assets/ui-records/provenance/` の更新だけを行う（`app/src/ui/uiAssets.ts` は自動生成なので、`tools/build-ui-registry.ps1` を実行し直す。画像の大きさ（w, h）は今のものと同じにして、コード側の寸法指定が変わらないようにする）。
既存素材と同じ built-in image_gen、同じビジュアルルール（`docs/codex/CODEX_PROMPT.md` の「ビジュアルルール」）を守る。

---

## ロゴの文字とデザイン

- 文字は **にゃっコレ**（「にゃ」と「っ」は小さい字。「コレ」はカタカナ。誤字・字形の崩れに注意）。
- 今のロゴ `app/assets/ui/brand/logo-nekomobby.png`（「にゃこモビー」）と **同じ質感・同じ作り**にする。
  - ぷっくりした立体のひらがな／カタカナ文字。
  - 前半の「にゃっ」は **こげ茶**（今の「にゃこ」と同じ色・同じ質感）、後半の「コレ」は **オレンジ**（今の「モビー」と同じ色・同じ質感）。
  - 「に」の左上に **猫耳**、「ゃ」と「コ」のあいだの上に **肉球**（今のロゴと同じモチーフ・同じ位置関係）。
  - 光源は左上、落ち影は下向きで弱く。縁に白いフリンジを残さない。
- 今のロゴの字形（丸みのある太い手書き風）の系統を保つ。別のフォントの印象にしない。
- 実在のロゴ・ブランドに似せない。

## 作り直す画像（4枚）

| # | パス | 大きさ | 内容 |
|---|---|---|---|
| 1 | `app/assets/ui/brand/logo-nekomobby.png` | 760×240、透過PNG | 新ロゴ本体。ファイル名は変えない（コードが参照している）。左右・上下を、今のロゴと同じくらいの余白で切る |
| 2 | `app/assets/ui/brand/splash.png` | 1179×2556、不透明 | 背景は `#FFF8F0` のべた塗り。1 のロゴを、横幅の約85%、画面の中央に置く。ほかの要素・文字・ビネットは入れない |
| 3 | `app/assets/ui/opening/logo-hero.png` | 1000×420、透過PNG | 1 のロゴを比例拡大して、透明な 1000×420 の中央に置く（今のものと同じ作り方。再生成せず、1 から派生させる。最大 940×297 に収める） |
| 4 | `app/assets/ui/share/watermark.png` | 360×120、透過PNG | 共有画像に重ねる透かし。1 のロゴを 360×120 に収め、不透明度を 0.6 にする（今のものと同じ処理） |

- 1 を先に作って確認し、2〜4 は **1 から派生**させる（字形がずれないように）。
- 「にゃこモビー」の文字を、どの画像にも残さない。

## 確認してから直すもの

次の画像に、アプリ名の文字が入っていないか確認する。入っていたら、同じ字形で作り直す（入っていなければ変更しない）。

- `app/assets/ui/brand/app-icon.png`（アイコン。文字が無ければそのまま）
- `app/assets/ui/share/` の各カード（`discovery-card*.png`、`travel-card*.png`、`video-intro.png`、`video-outro.png`）
- `app/assets/ui/opening/` の各画像
- `app/assets/ui/` 全体で、`manifest.json` の prompt に「にゃこモビー」が入っているもの（猫の名前としての「にゃこモビー」の文字は対象外）

猫の呼び名としての「にゃこモビー」（キャラクターの名前）は残す。**アプリ名として使われているロゴだけ**を直す。

## 記録

- `app/assets/ui/manifest.json` の該当項目の `prompt`、`method`、`processing`、`sha256`、`bytes` を更新する。
- `assets/ui-records/provenance/` に、作り直した理由（アプリ名を「にゃっコレ」へ変更）と元のロゴからの派生関係を書く。
- `assets/ui-records/previews/` に、旧ロゴと新ロゴを並べた比較画像を1枚、新ロゴを `#FFF8F0` と白の背景に置いた画像を1枚作る。

## 確認

- 「にゃっコレ」と読めるか（「ゃ」「っ」の小ささ、「コ」「レ」の字形）。
- 旧ロゴと並べたとき、大きさ・質感・色・余白がそろっているか。
- 明るい背景（クリーム・白）と、薄いオレンジ背景の上でも、文字が読めるか。
- 透過PNGに、白や黒のフリンジが無いか。
- `tools/build-ui-registry.ps1` を実行して、`uiAssets.ts` の寸法（w, h）が変わっていないか。
- 完了したら `git push origin codex/nyakkore-logo` まで行い、作り直したファイル名と、直さなかったファイル名（とその理由）を報告する。
