// 猫を迎えた直後に呼ばれる差し込み口。出会い画面（通り）が、迎えた直後（発見カードを出す前）に呼ぶ。
// 「名前をつける」ポップなど、迎えた直後に行いたい処理は、ここに登録する（登録が無ければ何もしない）。
// 返す Promise が終わるまで、発見カードは出さない。
export type AdoptEvent = { catId: string; day: string; extra: boolean }; // extra: お迎え券で迎えた
type Handler = (e: AdoptEvent) => void | Promise<void>;

let handler: Handler | null = null;

// 登録する。戻り値で外せる（アプリ全体に1つだけ）
export function setAdoptHandler(h: Handler | null): () => void {
  handler = h;
  return () => { if (handler === h) handler = null; };
}

export async function runAdoptHandler(e: AdoptEvent): Promise<void> {
  try { await handler?.(e); } catch { /* 名前付けの失敗でお迎えは止めない */ }
}
