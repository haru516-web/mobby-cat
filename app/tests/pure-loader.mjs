globalThis.__DEV__ ??= false; // goods.ts が開発用の表示に使う
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Metroの拡張子省略だけを解決する。画像はNodeで読めないため、catalogの画像ハンドルのみ0にする。
// 猫ID・条件・保存処理は本番ソースをそのまま使う。React/Expoはロードしない。
registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context); }
    catch (error) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) return next(specifier + '.ts', context);
      throw error;
    }
  },
  load(url, context, next) {
    // goods.ts が読む JSON（属性なしの import）は、ここで読み込む
    if (url.endsWith('.json')) return { format: 'module', shortCircuit: true, source: `export default ${readFileSync(fileURLToPath(url), 'utf8')};` };
    const loaded = next(url, context);
    if (url.endsWith('/data/catalog.ts')) return { ...loaded, source: String(loaded.source).replace(/require\('[^']+\.webp'\)/g, '0') };
    if (url.endsWith('/data/goods.ts') || url.endsWith('/data/homeBg.ts') || url.endsWith('/data/uiAssets.ts')) return { ...loaded, source: String(loaded.source).replace(/require\('[^']+\.(webp|png)'\)/g, '0') };
    return loaded;
  },
});
