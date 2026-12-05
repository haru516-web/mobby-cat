# Home goods asset provenance

Created 2026-12-05 on branch `codex/home-goods-assets` with the built-in image_gen tool for the six isolated goods. Product assets contain no cat or text. The generated PNGs were converted with FFmpeg to lossless RGBA WebP using alpha-premultiplied Lanczos scaling to avoid dark or light edge bleed. The scratcher was fitted to its square canvas, and the tower was bottom-anchored within its target canvas.

## Source prompts and construction

- `cat-tower.webp` — warm hand-painted game illustration of a freestanding sisal and natural-wood tower with three broad platforms and a top fabric hammock, isolated on transparency with a soft base shadow.
- `scratcher.webp` — low oval corrugated-cardboard scratching pad with a pale wood rim, isolated on transparency with a soft base shadow.
- `cardboard-box.webp` — plain open kraft box with a broad front-facing rounded doorway, isolated on transparency with a soft base shadow.
- `cat-bed.webp` — low oval plush bed with an oatmeal fabric rim and rust-colored inner cushion, isolated on transparency with a soft base shadow.
- `cushion.webp` — indigo Japanese zabuton with a small woven geometric pattern and rust piping, isolated on transparency with a soft base shadow.
- `cat-house.webp` — small pale-cedar cat house with a broad low roof, doorway, and visible cushion, isolated on transparency with a soft base shadow.
- `cardboard-box-front.webp` — extracted from the exact cardboard-box source pixels with an alpha mask over the nearest wall, preserving the doorway opening and the original canvas alignment.
- `cat-house-front.webp` — extracted from the exact cat-house source pixels with an alpha mask over the front facade, preserving the doorway opening and the original canvas alignment.
- `spots.json` — each item's x/y values are normalized to the full asset canvas. y marks the cat's foot-center. Spot scales were estimated using the 512 × 512 catalog cat sprite canvases and checked in `tower-spots.webp` and the room composites. The common `roll` action and the `sleep` / `peekaboo` actions follow the movement data in `catAct.ts`.
- `goods-sheet.webp` — composite of the six complete goods on a warm neutral background.
- `tower-spots.webp` — composite of four cats from `catalog.ts` placed at the four tower spots. The cat IDs are `british-shorthair`, `ragdoll`, `american-shorthair`, and `bengal`.
- `home-preview-lantern.webp` — composite over `room-home-lantern.webp`. Catalog cats are `british-shorthair`, `american-shorthair`, `ragdoll`, and `abyssinian`.
- `home-preview-engawa.webp` — composite over `room-home-engawa.webp`. Catalog cats are `siamese-seal-point`, `abyssinian`, `british-shorthair`, and `ragdoll`. The box and house cats are below their extracted front-wall layers.
- `home-preview-shrine.webp` — composite over `room-home-shrine.webp`. Catalog cats are `american-shorthair`, `ragdoll`, `bengal`, and `abyssinian`. The box cat is below its extracted front-wall layer.

All seven `room-home-*` background variants present on this branch were checked with the goods. Six are WebP and `room-home-full.png` is PNG.

## Dimensions and SHA-256

| File | Dimensions | SHA-256 |
|---|---:|---|
| `app/assets/goods/cat-tower.webp` | 900x1400 | `d6d5ade2984ea5445ff430979b3a6115eabebb7ce2373ae16e89f92bba6e361b` |
| `app/assets/goods/scratcher.webp` | 480x480 | `566119b17be7faf838dcae17ee068ee92fd640d1cbfa271436d37e9c1dce268c` |
| `app/assets/goods/cardboard-box.webp` | 640x520 | `40f0e9652139ace681ed93a8eaff2612e317502c52d8201082151572add5e823` |
| `app/assets/goods/cardboard-box-front.webp` | 640x520 | `40c6a7672798303a4683e357a6038cb8f2383f2c6a80f916162c5c26d2201d2b` |
| `app/assets/goods/cat-bed.webp` | 640x360 | `16bc5925c8f029981e3390821390a89af95fc56b4bb88596e725803f28b78a6d` |
| `app/assets/goods/cushion.webp` | 560x280 | `f57ecf521cc33f5c104766338ab706bea2e6ebdbeff615e8b39e3539b51de95b` |
| `app/assets/goods/cat-house.webp` | 720x640 | `f0e82bedcc06e393218645ce3e53e35e6dbd05700106f18c97fea09e820471fb` |
| `app/assets/goods/cat-house-front.webp` | 720x640 | `e22b5fabb67c635a34d62545bffbebc7d09a29c90b2a593283639f152415bcc0` |
| `docs/ui-reference/home-goods/goods-sheet.webp` | 1120x1080 | `579013db740e7fdb5b2375562d6bd6866330c2e4d3e0bb91115b38b6e309a0d4` |
| `docs/ui-reference/home-goods/tower-spots.webp` | 900x1400 | `2ec3cb3faab944599ec037f16432f1c8d098df4693e07974896d2e66dc819149` |
| `docs/ui-reference/home-goods/home-preview-lantern.webp` | 1125x2436 | `030dacf3056a77b3adedf981376b33a03898248127ac86d14c5b80fd7326be15` |
| `docs/ui-reference/home-goods/home-preview-engawa.webp` | 1125x2436 | `e6067154eef224f99031f0614843459e597f4828e5c798b8d3b682e073bc1ccf` |
| `docs/ui-reference/home-goods/home-preview-shrine.webp` | 1125x2436 | `6c5becd0dc3ecc4d55c30220691af32e86ad1b81ca5d1de1589c1235536dbc8d` |
