// 売る商品。商品 ID は App Store Connect と server/wrangler.toml の PRODUCT_CATALOG_JSON と完全に同じにする。
// 売るのは、お迎え券と、マンションの追加の棟と、ホームのグッズ・背景。どれも何回でも買える消耗型（棟の数・グッズの数はサーバーが購入の記録から数える）。
export type ProductKey = string; // 'ticket1' | 'ticket6' | 'building' | グッズ・背景の記号（'item:cat-tower-02'、'item:bg:xmas'）
export type Product = { key: ProductKey; sku: string; kind: 'in-app'; priceYen: number; tickets?: number; buildings?: number; item?: string };

// ホームのグッズ・背景（data/goods.ts、data/homeBg.ts と同じ id。背景は 'bg:' を付ける）と、価格（円）。基本の4点（キャットタワー・爪とぎ・ねこベッド・座布団）は無料なので売らない
export const ITEM_PRICES: Record<string, number> = {
  'cat-tower-02': 400, 'cat-tower-03': 400, 'cat-tower-04': 400, 'cat-tower-05': 400, 'cat-tower-06': 400, 'cat-tower-xmas': 400, 'cat-tower-newyear': 400,
  'cat-bed-02': 100, 'cat-bed-03': 100, 'cat-bed-04': 100, 'cat-bed-05': 100, 'cat-bed-06': 100, 'cat-bed-xmas': 100, 'cat-bed-newyear': 100,
  'cushion-02': 100, 'cushion-03': 100, 'cushion-04': 100, 'cushion-05': 100, 'cushion-06': 100,
  // 背景2点はいまは無料で、どこからも売らない。前の版で始めた購入を処理できるように、記号は残す
  'bg:xmas': 100, 'bg:newyear': 100,
};
export const itemKey = (item: string) => `item:${item}`;
// 製品 ID は、英数字・ピリオド・下線だけ（App Store Connect の決まり。ハイフンは使えない）
export const itemSku = (item: string) => `com.mobbycat.app.item.${item.replace(/[^A-Za-z0-9]/g, '_')}`;

export const PRODUCTS: Record<ProductKey, Product> = {
  ticket1: { key: 'ticket1', sku: 'com.mobbycat.app.ticket.1', kind: 'in-app', priceYen: 200, tickets: 1 },
  ticket6: { key: 'ticket6', sku: 'com.mobbycat.app.ticket.6', kind: 'in-app', priceYen: 1000, tickets: 6 },
  building: { key: 'building', sku: 'com.mobbycat.app.building.1', kind: 'in-app', priceYen: 500, buildings: 1 },
  ...Object.fromEntries(Object.entries(ITEM_PRICES).map(([item, priceYen]) => [itemKey(item), { key: itemKey(item), sku: itemSku(item), kind: 'in-app' as const, priceYen, item }])),
};
export const ALL_SKUS = Object.values(PRODUCTS).map((p) => p.sku);
export const isKnownSku = (sku: string) => ALL_SKUS.includes(sku);
