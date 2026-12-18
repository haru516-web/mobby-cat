// app/assets/cat-walk/<猫id>-walk.webp の中身から app/src/data/catWalk.ts（歩くシートの表）を作り直す。素材を足したら実行する。
// 使い方: node tools/build-cat-walk.mjs
import fs from 'node:fs';
import path from 'node:path';

const app = path.resolve(import.meta.dirname, '../app');
const dir = path.join(app, 'assets/cat-walk');
const files = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
const ids = files.map((f) => f.match(/^(.+)-walk\.webp$/)?.[1]).filter(Boolean);
const lines = ids.map((id) => `  '${id}': require('../../assets/cat-walk/${id}-walk.webp'),`);
const src = `// 通りを歩く猫のスプライトシート（4列×2行・8コマ・768×384・右向き。assets/cat-walk/<猫id>-walk.webp）。
// この表は assets/cat-walk の中身から作る（tools/build-cat-walk.mjs。素材を足したら作り直す）。
// ここに無い猫は、正面の絵を左右にゆすって進める簡易の歩きで代用する。
export const CAT_WALK: Record<string, number> = {
${lines.join('\n')}${lines.length ? '\n' : ''}};
`;
fs.writeFileSync(path.join(app, 'src/data/catWalk.ts'), src);
console.log(`${ids.length} cats`);
