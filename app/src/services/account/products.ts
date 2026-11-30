// 売る商品。商品 ID は App Store Connect と server/wrangler.toml の PRODUCT_CATALOG_JSON と完全に同じにする。
// 売るのは、お迎え券と、マンションの追加の棟。どちらも何回でも買える消耗型（棟の数はサーバーが数える）。
export type ProductKey = 'ticket1' | 'ticket6' | 'building';
export type Product = { key: ProductKey; sku: string; kind: 'in-app'; priceYen: number; tickets?: number; buildings?: number };

export const PRODUCTS: Record<ProductKey, Product> = {
  ticket1: { key: 'ticket1', sku: 'com.mobbycat.app.ticket.1', kind: 'in-app', priceYen: 200, tickets: 1 },
  ticket6: { key: 'ticket6', sku: 'com.mobbycat.app.ticket.6', kind: 'in-app', priceYen: 1000, tickets: 6 },
  building: { key: 'building', sku: 'com.mobbycat.app.building.1', kind: 'in-app', priceYen: 500, buildings: 1 },
};
export const ALL_SKUS = Object.values(PRODUCTS).map((p) => p.sku);
export const isKnownSku = (sku: string) => ALL_SKUS.includes(sku);
