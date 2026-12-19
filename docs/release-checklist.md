# 公開までの手順（サーバー・Apple・アプリ）

2026-10-28 作成、2026-12-20 更新。B〜E は実施済みの手順の記録。これから出す版で必要なことは、下の「次の版を出す前に」。「誰が」の列：**あなた**＝アカウントの契約や支払い・秘密鍵など本人でなければできないもの。**私**＝コードや設定ファイルの作成。**どちらでも**＝コマンド操作（実行は頼まれたときだけ）。

## 次の版を出す前に（2026-12-20 時点）

- [ ] 版番号を決める（`app.json` は 1.2.0。App Store Connect の下書きは 1.2.0 のまま）。
- [ ] 出会いの通りの確認用の一時コード（`streetPlan.ts`、`streetConfig.ts`）を戻す。
- [ ] 公開ページ（ポリシー・サポート）の変更をデプロイする（`server/` で `npx wrangler deploy`。頼まれたときだけ）。
- [x] App Store Connect の 1.2.0 下書きの説明文・新機能・審査メモを差し替えた（2026-12-20）。
- [ ] 掲載のスクリーンショットを、お世話と通りの画面に更新する。
- [ ] 実機で確認する：掃除と虫、お世話、撮影の親密度、通りのお迎え、下のナビの文字（幅375で「コレクション」が切れる）。
- [ ] ビルドと提出（頼まれたときだけ）。

## 進め方の順番

Apple Developer Program は、mobidou で登録済み（同じ Team を使う）なので、承認待ちはありません。Cloudflare とアプリ側から進められます。

| 段階 | 内容 | 待ち時間 |
|---|---|---|
| A | Apple Developer Program（登録済み。何もしない） | なし |
| B | Cloudflare にサーバーとデータベースを作る（Apple の承認を待たずにできる） | 当日 |
| C | 運営者名・連絡先を決め、公開ページの URL を確定する | 当日 |
| D | Apple 側の登録（App ID、アプリ、契約、商品、鍵） | 契約・税務の確認に 数日かかることがある |
| E | アプリ側の接続を実装する（私） | 実装期間 |
| F | TestFlight で実機の検証をする | 数日 |
| G | ストア素材と申請の準備 | 並行 |
| H | 審査に出し、通ったら公開する | 審査 1〜2日が目安 |

---

## A. Apple Developer Program

登録済み（mobidou で使用中）。にゃっコレも同じ Team で出す。新しく申し込む必要はない。年会費の更新日だけ、Apple Developer のアカウントで確認しておく。

## B. Cloudflare のサーバーとデータベース（2026-10-28 実施済み）

実施結果：D1 `nyakomobby`（ID は `server/wrangler.toml`）を作成し、`schema.sql` を適用し、`nyakomobby-server` をデプロイした。公開 URL は `https://nyakomobby-server.mobidou.workers.dev`。`/health` と公開 3 ページが開くことを確認済み。以下は、作り直すときの手順。

**URL の方針（2026-10-28 決定）**：独自ドメインにはせず、`workers.dev` のまま使う。URL の中の `mobidou` は、Cloudflare アカウントのサブドメインで、mobidou と共有している。`mobby.online` は公式サイト（Vercel）とメールで使われ、DNS は お名前.com にあるため、触らない。
- アカウントのサブドメインを変えると、**同じアカウントの全 Worker の URL が変わり、古い URL は使えなくなる**とみなす（公式には明記なし）。変えるなら、**公開前に**行い、mobidou とにゃっコレの両方で、次を更新する：アプリのサーバー URL、App Store Connect の Server Notifications URL、プライバシーポリシー・サポートの URL。
- にゃっコレのアプリは、サーバー URL を 1 か所の定数にまとめる。
- 公開ページの運営者名・連絡先（C）が埋まるまでは、アプリからこの URL へリンクしない（今は「【要設定】」の表示が、そのまま見える）。

`wrangler` は、この PC でログイン済み。`server/` の中で、順に実行する。

1. `npx wrangler d1 create nyakomobby`
2. 出力された `database_id` を、`server/wrangler.toml` の `database_id` に入れる（私が書き換える）。
3. `npx wrangler d1 execute nyakomobby --remote --file=./schema.sql`
4. `npx wrangler deploy`
5. 出力された URL（`https://nyakomobby-server.<サブドメイン>.workers.dev`）を控える。
6. 動作確認：`/health` が `{"ok":true}` を返し、`/privacy` `/support` `/legal` が開く。

注意：Cloudflare の無料プランは、Worker の CPU 時間が 1 回 10ms までです。購入の署名検証がこれを超えると、エラーになります。購入の検証を実機で試したときに超えるようなら、月 $5 の有料プランにする。

**2026-10-29 の変更**：購入の記録に列を足した。本番の DB に `server/migrations/0002_purchase_price.sql` を流してから、デプロイする（順番を逆にしない。手順は `server/README.md`「データベースの変更」）。

## C. 運営者名・連絡先・公開 URL

1. 運営者名（屋号など）と、サポート用のメールアドレスを決める（あなた）。
2. `server/src/operator.ts` の「【要設定】」を埋める。`privacyPolicy.ts` と `legalNotice.ts` の「制定日」「最終更新日」も埋める（私）。
3. `npx wrangler deploy` で、公開ページを更新する。
4. 独自ドメインを使う場合は、Cloudflare でドメインを Worker に結びつける（あなた）。
5. `app/src/data/appInfo.ts` の `SUPPORT_EMAIL`、`PRIVACY_URL`、`TERMS_URL` を埋める（私）。

## D. Apple 側の登録（あなた）

### D1. 契約・税務・口座（有料のアプリ内課金に必須）
App Store Connect → 「契約／税金／銀行口座」で、「有料App」の契約が有効で、口座と税務情報が入っていることを確認する。mobidou で課金を出しているなら、済んでいる可能性が高い。済んでいなければ、同意して入力する（これが済んでいないと、課金の商品は使えない）。

### D2. App ID
Certificates, Identifiers & Profiles → Identifiers で、Bundle ID `com.mobbycat.app` を登録し、次の機能を有効にする。
- Sign in with Apple
- In-App Purchase

### D3. Sign in with Apple の鍵
Keys で、「Sign in with Apple」を有効にした鍵を作り（mobidou の鍵とは別に、にゃっコレの App ID に結びつけた鍵を新しく作る）、`.p8` ファイルをダウンロードする（**ダウンロードは一度だけ**）。控えるもの：Team ID、Key ID、`.p8` の中身。

### D4. サーバーのシークレット（あなた）
`server/` で、次を登録する（`.p8` の中身は、リポジトリに入れない）。

```bash
npx wrangler secret put APPLE_TEAM_ID
npx wrangler secret put APPLE_SIGN_IN_KEY_ID
npx wrangler secret put APPLE_SIGN_IN_PRIVATE_KEY
```

### D5. アプリの作成
App Store Connect → マイApp → 新規App。プラットフォーム iOS、名前「にゃっコレ」（重複していると使えないので、候補を用意しておく）、プライマリ言語 日本語、Bundle ID `com.mobbycat.app`、SKU は任意。

### D6. アプリ内課金の商品
アプリ → 収益化 → アプリ内課金 / サブスクリプションで登録する。商品 ID は、`server/wrangler.toml` の `PRODUCT_CATALOG_JSON` と**完全に一致**させる。

> いまの商品は、下の表の3点と、グッズの19点（`com.mobbycat.app.item.*`。一覧は `app/src/services/account/products.ts`）。すべて消耗型。サブスクリプションはない。背景2点（`bg_xmas`、`bg_newyear`）は無料にしたので、App Store Connect で配信から削除した（2026-12-20）。

| 商品 | 種類 | 商品 ID（仮） | 価格 |
|---|---|---|---|
| お迎え券 1 枚 | 消耗型 | `com.mobbycat.app.ticket.1` | ¥200 |
| お迎え券 6 枚 | 消耗型 | `com.mobbycat.app.ticket.6` | ¥1,000 |
| マンション 1棟追加（2026-11-29 追加） | 消耗型 | `com.mobbycat.app.building.1` | ¥500 |

- 価格は、App Store Connect で選べる価格帯にあるか確認する（mobidou では ¥250 が選べなかった）。
- 各商品に、表示名・説明・審査用のスクリーンショットが要る。

### D7. サーバー通知（App Store Server Notifications V2）
アプリ → 一般 → App情報 → App Store Server Notifications で、本番とサンドボックスの両方に `https://<Worker の URL>/apple/notifications` を設定し、バージョン 2 を選ぶ。

### D8. サンドボックステスター
Users and Access → Sandbox → テスター で、テスト用の Apple Account を作る。TestFlight での購入検証に使う。

## E. アプリ側の接続（私）

2026-10-28 に実装（設計は `docs/account-design.md`）。型チェックと Web 表示、サーバーとの通信までは確認済み。**実機（開発ビルド・TestFlight・サンドボックス）での検証は未実施。**

1. アカウント：初めて購入するかApple連携するときに匿名アカウントを作る。認証の secret は `expo-secure-store`（Keychain）に保存する。
2. Apple でサインイン（`expo-apple-authentication`）：連携と、新しい端末での引き継ぎ。
3. ~~課金の前に、Apple 連携を必須にする。~~ **やめた（2026-10-29）**：Apple 連携は任意。購入は匿名のアカウントのままでき、購入のあとに任意で案内する（ガイドライン 5.1.1）。
4. 購入（`expo-iap`、StoreKit 2）：`appAccountToken` にアカウントの `userId` を付け、サーバーで検証してから付与する。購入の復元も実装する。
5. クラウドセーブ：Apple 連携後に、記録を保存・復元する。
6. アカウント削除の画面。
7. ショップの「無料付与」を削除する（テスト用の分岐）。
8. `app.json` に `ITSAppUsesNonExemptEncryption: false`、Sign in with Apple の設定を追加する。
9. App Privacy・プライバシーポリシーを、実際の通信に合わせて更新する。

`expo-iap` と `expo-apple-authentication` は、ネイティブコードを含むため、Expo Go では動かない。開発ビルドが必要になる。**ビルドは、あなたがその場で頼んだときだけ実行する。**

## F. ビルドと TestFlight

1. `eas.json` を作る（development / preview / production。`production` は build 番号の自動加算）（私）。
2. Expo のアカウントで `eas init` し、Apple の認証情報を設定する（あなた）。
3. TestFlight 向けのビルドを作って、アップロードする（**頼まれたときだけ実行**）。
4. 実機で確認する：歩数、位置情報、カメラ、20 時の通知、Apple 連携、購入（サンドボックス）、購入の復元、アカウント削除、機種変更の引き継ぎ。
5. Cloudflare の CPU 時間（B の注意）を、購入の検証で実測する。

## G. ストア素材と申請の準備

- 紹介文、キーワード、サブタイトル（日本語。多言語化は公開後）。
- スクリーンショット（iPhone 6.9 インチ、iPad を対応するなら iPad も）。`marketing/` の素材を使える。
- App Privacy の回答（`docs/app-store-privacy.md` を、にゃっコレ向けに作る）。
- 出会いの仕組みの開示（2026-11-12 更新）：条件をすべて満たした猫は全員が候補になり、抽選・絞り込み・ひらく操作はない。ショップの「出会いの仕組み」・掲載文・審査メモに、同じ説明を書く。
- 年齢区分：回答は運営者が決定します。購入時の抽選はなく、候補は20時に確定し、全員が最初から見えます。この仕組みに対する質問票回答と審査メモを、提出前に整合させます。
- 審査用メモ：`docs/app-review-notes.md` の1か所にまとめる。
- プライバシーポリシー URL（`/privacy`）、サポート URL（`/support`）。

## H. 審査と公開

1. 審査に提出する。このとき `PURCHASE_ENVIRONMENTS` は `Production,Sandbox` のままにする（審査はサンドボックスで購入する）。
2. 通ったら公開する。
3. **`PURCHASE_ENVIRONMENTS` は、公開後も `Production,Sandbox` のままにする**（2026-10-29 変更）。アップデートの審査でも、審査員はサンドボックスで購入するので、外すと次の審査で購入が失敗する。サンドボックスの購入ができるのは、開発者が作ったテスターと TestFlight・審査だけで、一般の利用者はできない。サンドボックスの購入は `purchases.environment = Sandbox` で記録されるので、売上の集計から除く。

## 公開後

- 多言語化（英語、韓国語、中国語）。
- 起動時の App Store Server API による、購入状態の再照合。
- クラッシュ・購入の監視。

### 2026-10-30 消費復旧・購入証明の再利用防止

- 本番DBはバックアップ後、未適用の移行を番号の順に適用し、サーバーをデプロイしてからアプリを公開します。
- アカウントごとの引継ぎは、独立した引継ぎコードを要求します（購入証明は要りません）。応答喪失時は新端末に保存した同じ鍵で再送します。違う鍵への再利用は拒否します。

### 引継ぎコード（2026-10-30 追補）
- 残高を含むアカウントの引継ぎには、旧端末の設定→アカウントで発行する独立した引継ぎコード（30日・再発行で旧コード失効）が必要です。新端末のショップで入力し、購入を復元します。コードは1台の新しい鍵にだけ使え、通信応答喪失時は同じ保存済みの鍵で再送できます。Apple引継ぎでコードは失効します。
- Apple連携済みはAppleで引き継ぎます。匿名のゲーム記録はコードに含まれません。コードと旧端末を両方失うと、お迎え券は回復できません。購入後の案内と保管を実機確認します。

### パスの移動（2026-10-30 追補）
- `server/migrations/0005_plan_owners.sql` を適用してから、サーバーをデプロイします。
