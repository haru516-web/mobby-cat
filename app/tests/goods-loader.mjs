import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Node で、ホームの配置の計算（goods.ts・catFeet.ts）だけを読むための設定。拡張子の省略を解決し、JSON は読み込み、画像のハンドルは 0 にする。
registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context); }
    catch (error) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) return next(specifier + '.ts', context);
      throw error;
    }
  },
  load(url, context, next) {
    if (url.endsWith('.json')) return { format: 'module', shortCircuit: true, source: `export default ${readFileSync(fileURLToPath(url), 'utf8')};` };
    const loaded = next(url, context);
    if (url.endsWith('/data/goods.ts')) return { ...loaded, source: String(loaded.source).replace(/require\('[^']+\.webp'\)/g, '0') };
    return loaded;
  },
});
