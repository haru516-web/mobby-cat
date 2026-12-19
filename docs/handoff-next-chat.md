# 引き継ぎメモ（2026-12-20）

次のチャットの最初に貼る用。

---

にゃっコレ（D:\mobby-cat）の続きの作業をお願いします。

## 作業場所
- ブランチ `feature/care-and-street`、フォルダは `D:\mobby-cat` 本体。`main` は取り込みとビルドの元。
- お世話・通り・通貨の変更のうち、後半は未コミット。最初に `git status` で確認する。コミットと push は頼まれたときだけ。

## 最初に読むもの
- `docs/game-design.md`（いまの仕様）
- `app/src/README.md`（コードの地図と守るルール）
- `docs/release-checklist.md` の「次の版を出す前に」

## いまの状態
- にゃこモビー作成は試作段階なのでアプリから外し、`prototypes/cat-maker/` に置いた。
- 写真の親密度は、1匹につき1日1枚まで。
- 出会いの通りに、歩きの確認用の一時コードが残っている（`features/deai/streetPlan.ts`、`streetConfig.ts`）。このためテストが1件失敗する。
- 公開ページ（`server/src/`）の文面を直したが、未デプロイ。

## 守ること
- ビルドは頼まれたときだけ。
