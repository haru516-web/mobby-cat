// 画面に出る日本語を、ソースから全部抜き出す。差し込み部分は {0}{1}… にする（画面側の照合と同じ形）
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const ts = require('typescript');
export const JP = /[぀-ヿ㐀-鿿々]/;
const root = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

function sources(dir, out = []) {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) { if (p !== 'src/i18n') sources(p, out); }
    else if (/\.tsx?$/.test(p)) out.push(p);
  }
  return out;
}

export function extractKeys() {
  const keys = new Map(); // key -> file
  for (const file of [...sources('src'), 'App.tsx']) {
    const sf = ts.createSourceFile(file, fs.readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const add = (s) => { const k = s.trim(); if (JP.test(k) && !keys.has(k)) keys.set(k, file); };
    const visit = (x) => {
      if (ts.isTypeNode(x)) return;
      if (ts.isJsxElement(x) || ts.isJsxFragment(x)) {
        // 文字と {式} が並ぶ所は、画面では1つの文になるので、まとめて1つの形にする
        let text = '', n = 0;
        const flush = () => { add(text); text = ''; n = 0; };
        for (const c of x.children) {
          if (ts.isJsxText(c)) text += c.text.replace(/[ \t]*\n\s*/g, '');
          else if (ts.isJsxExpression(c)) { if (c.expression) text += ts.isStringLiteral(c.expression) ? c.expression.text : `{${n++}}`; }
          else flush();
        }
        flush();
        ts.forEachChild(x, (c) => { if (!ts.isJsxText(c)) visit(c); });
        return;
      }
      if (ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) add(x.text);
      else if (ts.isTemplateExpression(x)) add(x.head.text + x.templateSpans.map((s, i) => `{${i}}` + s.literal.text).join(''));
      ts.forEachChild(x, visit);
    };
    visit(sf);
  }
  return keys;
}
