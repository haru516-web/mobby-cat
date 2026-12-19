# にゃっコレ（にゃこモビー）

毎日の暮らし（歩数・電池・天気・暦）に合わせて猫と出会い、迎えた猫をお世話しながら集めるコレクションゲーム（iOS / Expo）。

## まず見る場所

| 知りたいこと | 見る場所 |
|---|---|
| 企画・仕様 | [docs/game-design.md](docs/game-design.md)（全体の仕様）、[docs/cat-conditions.md](docs/cat-conditions.md)（出会いの条件） |
| 公開に向けた残りのタスク | [docs/release-checklist.md](docs/release-checklist.md)、[docs/growth-plan.md](docs/growth-plan.md) |
| 「この機能のコードはどこ？」 | [app/src/README.md](app/src/README.md) |
| 文書の一覧 | [docs/README.md](docs/README.md) |
| 画像はどこにある？どう作る？ | [assets/README.md](assets/README.md) |
| スクリプトの使い方 | [tools/README.md](tools/README.md) |

## フォルダの地図

```
mobby-cat/
├─ app/          Expo アプリ本体（これだけがアプリになる）
│  ├─ App.tsx    起動と画面の切り替え
│  ├─ app.json   アプリの設定（名前・アイコン・権限の説明文）
│  ├─ src/       コード（機能ごと）
│  ├─ tests/     テスト
│  └─ assets/    アプリに入る画像・音
├─ server/       アカウント・購入・クラウドセーブ・公開ページ（Cloudflare）
├─ assets/       アプリに入らない素材と記録
├─ prototypes/   試作（アプリに入らない。にゃこモビー作成はここ）
├─ marketing/    告知の素材
├─ docs/         企画書・仕様・依頼書
└─ tools/        画像の変換・一覧生成などのスクリプト
```

## 動かす

```bash
cd app
npm install
npm run web        # ブラウザで確認（http://localhost:8081）
npx tsc --noEmit   # 型チェック
npm test           # テスト
npx expo lint      # lint
```

課金と Apple サインインはネイティブの機能なので、実機の確認には開発ビルドか TestFlight が要る。ビルド（EAS / Xcode）は、依頼されたときだけ行う。

## ブランチ

- `main` は取り込みとビルドの元。作業は機能ごとのブランチで行う。
- Codex に画像を頼むときは、指示書（`docs/codex/`）と `codex/<名前>` ブランチを用意する。worktree は Codex が作る。
