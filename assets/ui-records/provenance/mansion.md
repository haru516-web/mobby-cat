# にゃこマンション画像部品の制作記録

対象: `codex/home-rooms-parts`。制作指示は同ブランチの `docs/codex/HOME_ROOMS_PARTS_PROMPT.md`。

## 制作方法

組み立て可能な部品と部屋背景は ImageGen で個別に生成し、FFmpeg で指定寸法に合わせて WebP 化した。透過が必要な部品はアルファを残し、枠の開口部や角を加工した。以下の「生成指示」は各生成時の内容の要旨。

| ファイル | 生成指示（要旨）と加工 |
|---|---|
| `app/assets/mansion/sky.webp` | 画面固定用の縦長の夕暮れ空。藤色と桃色の雲、遠景の山、左右上端の桜枝。建物・地面・文字なし。1320×2868にリサイズ、非透過 WebP。 |
| `app/assets/mansion/ground.webp` | 横長の夕暮れの和風庭。左右に石灯籠・植え込み・桜、中央に飛び石と花びら。生成元を1500×700に縮尺した後、中央の接地線が低かったため、元画像下側の土の模様（y=520..640）を中央の x=280..1220、y=80..200 に使い、左右端をぼかして元の地面へなじませた。y=180..240で元画像へ戻し、中央の接地線をy=80にした。上側の庭以外は透過。初稿は位置が合わず、庭の構図を保つ生成元を選び直してから調整。白・濃色背景に重ねて透過縁を確認。 |
| `app/assets/mansion/roof.webp` | 幅いっぱいに軒が出る、夕暮れ色の瓦屋根。和風の木造建築に合わせ、左右端と軒下まで屋根として読める形にした。背景を透過し1260×420に調整。 |
| `app/assets/mansion/floor.webp` | 縦につなぐ木造の壁一階分。左右窓の位置を x=60/660、窓寸法を540×360、上端から y=30 に合わせ、下窓枠内に飾りを置かない。左右外側を透過。初稿の上下にあった各5pxの透明余白を除き、1260×540に再スケールして床同士の空隙をなくした。5階を連結したプレビューで境界を確認。 |
| `app/assets/mansion/base.webp` | 建物一階下の幅広い石積み土台と中央の石段。上端から石を開始し、接地線を y=260 に置く指示。生成画像の石部分を切り出して幅1260・高さ260に縮尺し、下に透過40pxを加えて1260×300にした。 |
| `app/assets/mansion/window-frame.webp` | 540×360の木製窓枠。背景透過後、内側 x=24..516 / y=24..336 を完全に抜き、部屋背景と猫を下に置けるようにした。 |
| `app/assets/mansion/window-locked.webp` | 540×360の閉じた障子と金色の錠。暗くしすぎず、部屋の絵・猫・文字なし。四隅を半径約24pxで透過。 |
| `app/assets/mansion/window-current.webp` | 窓と札をまとめて囲むオレンジ色の光る枠。580×505。内側 x=20..560 / y=20..485 を透過し、窓と札が見えるようにした。 |
| `app/assets/mansion/plate.webp` | 540×90のクリーム色の部屋番号札。金色の細い縁、中央は無地。四隅の外側を透過。 |
| `app/assets/mansion/badge-current.webp` | 220×66のオレンジ色の小札。「表示中」の文字なし。丸い角の外側を透過。 |
| `app/assets/mansion/home-icon.webp` | 300×300、縮小しても和風と分かる、灯りのある木造家屋のアイコン。周囲を透過。 |
| `app/assets/mansion/window-bg-lantern.webp` | 既存 `app/assets/ui/bg/room-home-lantern.webp`（提灯の座敷）を内容の参照にし、提灯・障子・床の暖色を残した室内背景。猫・人・文字なし。床境界を y≈235 に調整。 |
| `app/assets/mansion/window-bg-room.webp` | 既存 `app/assets/ui/bg/room-home-full.png`（おへや）を参照した、観葉植物と家具の明るい部屋。猫・人・文字なし。床境界を y≈235 に調整。 |
| `app/assets/mansion/window-bg-street.webp` | 既存 `app/assets/ui/bg/room-home-street.webp`（商店街）を参照した、夕暮れの木造商店街。猫・人・文字なし。床境界を y≈235 に調整。 |
| `app/assets/mansion/window-bg-golden.webp` | 既存 `app/assets/ui/bg/room-home-golden.webp`（金の本堂）を参照した、金色の仏像・灯明の本堂。猫・人・文字なし。床境界を y≈235 に調整。 |
| `app/assets/mansion/window-bg-monk.webp` | 既存 `app/assets/ui/bg/room-home-monk.webp`（おつとめ）を参照した、畳と仏壇の部屋。人物を入れる場合は全身が収まる指示。猫・文字なし。床境界を y≈235 に調整。 |
| `app/assets/mansion/window-bg-engawa.webp` | 既存 `app/assets/ui/bg/room-home-engawa.webp`（秋の縁側）を参照した、秋色の庭が見える縁側。猫・人・文字なし。床境界を y≈235 に調整。 |
| `app/assets/mansion/window-bg-shrine.webp` | 既存 `app/assets/ui/bg/room-home-shrine.webp`（桜の神社）を参照した、桜と灯籠のある神社。猫・人・文字なし。床境界を y≈235 に調整。 |

部屋背景はすべて540×360の非透過画像。窓の合成確認には既存 `app/assets/cats/*.webp` を加工せずに使用した。プレビュー文字には指定の M Plus Rounded 1c を使い、文字・猫は部品画像に焼き込んでいない。

## 納品画像の寸法・容量・SHA-256

容量はバイト。各 SHA-256 は完成ファイルに対する値。

| ファイル | 寸法 | bytes | SHA-256 |
|---|---:|---:|---|
| `app/assets/mansion/badge-current.webp` | 220×66 | 3542 | `3f7edff8bba2435ab0a2a4041037e147fab3f055f687a7abb339d12e94a4b72d` |
| `app/assets/mansion/base.webp` | 1260×300 | 93336 | `71eb483ef6da01c764282799da03def9570e4b5fa9b2625a812e57f24f9a423a` |
| `app/assets/mansion/floor.webp` | 1260×540 | 299530 | `1b498fa7df207d4de1ab517ebe1cbfce436523333cadefc7ed2b2490f211bbe5` |
| `app/assets/mansion/ground.webp` | 1500×700 | 267584 | `2661b3c31b6369cffbcf31616c3dfbb2369199c20d6425083408a47b10bbc189` |
| `app/assets/mansion/home-icon.webp` | 300×300 | 30152 | `8d7984af57d2ded54f20aba43d3f56908d37fc28a8a1cd44355c03b982a23ce8` |
| `app/assets/mansion/plate.webp` | 540×90 | 5800 | `9e152e5853336f1ed099e5f5c77e408a7c5cdb0041f321b3d98b5aae29ae10f4` |
| `app/assets/mansion/roof.webp` | 1260×420 | 91200 | `7a7347b036af37623641ff1d2c436dcd17c27f050f72689d0525abab46bdf69b` |
| `app/assets/mansion/sky.webp` | 1320×2868 | 140024 | `37b57a39230114187c584f077b51619b4709f56a5dd09a9b4b36939bbd70ec63` |
| `app/assets/mansion/window-bg-engawa.webp` | 540×360 | 58130 | `8efaa25af5f0ba7b0c5f17f1961c52ed24a7cbb39e2d18ffb439507ff408de9c` |
| `app/assets/mansion/window-bg-golden.webp` | 540×360 | 58346 | `0b422dbf8039788c2ac3fa409537ccddf940eea74004fa0c7a543150bb377f73` |
| `app/assets/mansion/window-bg-lantern.webp` | 540×360 | 30698 | `b90f1a71769beaa303fc0fbc5120def10c48907382d811ef76a594506d78ac07` |
| `app/assets/mansion/window-bg-monk.webp` | 540×360 | 36254 | `3c1c4a75e94bed2c92aab57103b34c7c5593f0ef59f1d603743eb596e819eba4` |
| `app/assets/mansion/window-bg-room.webp` | 540×360 | 48492 | `b4f6c40ca8dc3f299299756a7271215a49d5c4fc6b9d9322f2c84f7bc4890ab0` |
| `app/assets/mansion/window-bg-shrine.webp` | 540×360 | 57908 | `4e396befa1b5a797578203245661d04c4f60bf896a331b37cd0a80c23a20226b` |
| `app/assets/mansion/window-bg-street.webp` | 540×360 | 54874 | `3c5aadf43325f811e38b7722df162446aa775a0e4d5eeeff33f405590cf4f0d1` |
| `app/assets/mansion/window-current.webp` | 580×505 | 19142 | `0c73408b1b1e30e0af58bd2078a70b89a229fd2b4557f9786ef919fbeec7726c` |
| `app/assets/mansion/window-frame.webp` | 540×360 | 7874 | `c382098eb337db5d993e1b8a0c990107616c9617d93019139a86ebde5b1ba976` |
| `app/assets/mansion/window-locked.webp` | 540×360 | 44526 | `39d7f535470909bfc7f1c509b2b2bb4fb68e87e4223318aba15c6ef212dd9e63` |
| `docs/ui-reference/rooms/parts-preview-1room.webp` | 1125×2436 | 280210 | `f57e54248cc2c5f80e8dc9434da5045bfc4f35ab92da1cc09612a0e3922587f3` |
| `docs/ui-reference/rooms/parts-preview-4rooms.webp` | 1125×2436 | 419618 | `765ae88fc3896f2d8e8bccadce0212b219f0656561bc09b1d3a08c7749dc1db5` |
| `docs/ui-reference/rooms/parts-preview-many.webp` | 1125×2436 | 536008 | `88fbf6c4dccad192d5eec22f490eea0ec4b8f89dccf55e502d28db0633b9412f` |

## 確認

- 18部品と3プレビューを開いて確認。部品寸法、透過、窓位置、空の角・庭の中央、表示中枠の内抜き、札の角を確認。地面の中央はx=750でy=79が透明、y=80から不透明であることを確認。
- 透過部品を明るいクリーム色と濃い紫色の背景に合成して縁を確認。目立つ白・黒の縁取りは見つからなかった。
- 1室プレビューで101（猫3匹）と102（あと6匹）、4室プレビューで101/102/201（各8匹）、202（1匹）、301（あと8匹）を確認。
- 5階連結プレビューで1301/1302が中央に見え、各階間に背景の抜けがないことを確認。
- プレビューはいずれも1125×2436。全納品画像21枚の合計は2,582,198 bytes（約2.46 MiB）で、各画像は指定上限内。
- アプリコード・既存素材は変更していない。ビルドと開発サーバーは未実行。

## 組み込み時の差し替え

- `window-bg-lantern.webp`：生成した版は天井と桜だけで床がなかったため、既存の `app/assets/ui/bg/room-home-lantern.webp` の y=377〜949 を切り出して 540×360 に縮小したものに差し替えた（FFmpeg）。

## garden-side.webp（組み込み時に追加）

- 寸法：300×260、透過あり
- 作り方：`ground.webp` の左上を切り出し、左 50px・右 70px・下 70px の透明度をなだらかに下げた。棟を横に並べたとき、灯籠と植え込みを土台の手前に継ぎ目なく重ねるため。
- ffmpeg のフィルタ：`crop=300:260:0:0,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*min(1,X/50)*min(1,(299-X)/70)*min(1,(259-Y)/70)'`
- バイト数：53596
- sha256：`3d36bf78bd7c3ed349b2bf9bbf7e03cdfd97d1cb640ee914136f617265b2b249`
