// 言語の対応。コードと保存データは日本語のまま持ち、画面に出す瞬間にだけ tt() で訳す。
// 辞書の見出しは日本語の文そのもの。差し込みのある文は {0}{1}… の形で持ち、できあがった文と突き合わせる。
export type Lang = 'ja' | 'en' | 'ko';
export type Dict = Record<string, string>;

const JP = /[぀-ヿ㐀-鿿々]/;
let lang: Lang = 'ja';
let exact = new Map<string, string>();
let patterns: { re: RegExp; order: number[]; out: string; weight: number }[] = [];
const cache = new Map<string, string>();
export const missing = new Set<string>(); // 訳が無かった文（確認用）

export const language = () => lang;

export function setLanguage(next: Lang, dict: Dict = {}) {
  lang = next;
  cache.clear();
  missing.clear();
  exact = new Map(Object.entries(dict));
  patterns = Object.entries(dict).filter(([k]) => /\{\d\}/.test(k)).map(([k, out]) => {
    const parts = k.split(/\{(\d)\}/);
    let re = '', weight = 0;
    const order: number[] = [];
    parts.forEach((p, i) => {
      if (i % 2) { order.push(Number(p)); re += '([\\s\\S]*?)'; }
      else { weight += p.length; re += p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    });
    return { re: new RegExp(`^${re}$`), order, out, weight };
  }).sort((a, b) => b.weight - a.weight);
}

// 韓国語の助詞は、前の字にパッチムがあるかで形が変わる
const JOSA: [RegExp, string, string][] = [
  [/(.)(?:이\(가\))/g, '이', '가'],
  [/(.)(?:을\(를\))/g, '을', '를'],
  [/(.)(?:은\(는\))/g, '은', '는'],
  [/(.)(?:와\(과\))/g, '과', '와'],
  [/(.)(?:\(으\)로)/g, '으로', '로'],
];
export function josa(s: string): string {
  return JOSA.reduce((text, [re, closed, open]) => text.replace(re, (all, prev: string) => {
    const code = prev.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return all; // ハングル以外の後ろは、両方の形を残す
    const jong = code % 28;
    return prev + (jong && !(closed === '으로' && jong === 8) ? closed : open);
  }), s);
}

function find(s: string): string | null {
  const hit = exact.get(s);
  if (hit !== undefined) return hit;
  for (const p of patterns) {
    const m = p.re.exec(s);
    if (!m) continue;
    const args: string[] = [];
    p.order.forEach((n, i) => { args[n] = tt(m[i + 1]); });
    // 手がかりの字が少ない形（{0}月 など）は、差し込みも訳せたときだけ使う
    if (p.weight < 3 && args.some((a) => JP.test(a ?? ''))) continue;
    return p.out.replace(/\{(\d)\}/g, (_, n: string) => args[Number(n)] ?? '');
  }
  // 「名前。どこにいるか」「名前, No.001」「条件・条件」のように区切りでつないだ文は、分けて訳す
  for (const [sep, joint] of [['。', '. '], [', ', ', '], [': ', ': '], ['・', ' · ']]) {
    if (!s.includes(sep)) continue;
    const parts = s.split(sep).map((x) => tt(x));
    if (parts.every((x) => !JP.test(x))) return parts.join(joint);
  }
  return null;
}

export function tt(s: string): string {
  if (lang === 'ja' || !s || !JP.test(s)) return s;
  const done = cache.get(s);
  if (done !== undefined) return done;
  const core = s.trim();
  let out = find(core);
  if (out === null) { missing.add(core); out = core; }
  else if (lang === 'ko') out = josa(out);
  const full = s.slice(0, s.indexOf(core)) + out + s.slice(s.indexOf(core) + core.length);
  if (cache.size > 4000) cache.clear();
  cache.set(s, full);
  return full;
}
