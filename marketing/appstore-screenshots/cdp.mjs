// Minimal Chrome DevTools Protocol helper (headless Chrome, Node 24 built-in WebSocket)
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch(profile, extra = [], port = 9333) {
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--hide-scrollbars', '--mute-audio', ...extra, 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(500);
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {}
  }
  if (!target) throw new Error('Chrome did not start');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const waiting = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); const w = waiting.get(m.id); if (w) { waiting.delete(m.id); m.error ? w.j(new Error(m.error.message)) : w.r(m.result); } };
  const send = (method, params = {}) => new Promise((r, j) => { const id = ++seq; waiting.set(id, { r, j }); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  const viewport = (width, height, deviceScaleFactor, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
  const goto = async (url, wait = 2000) => { await send('Page.navigate', { url }); await sleep(wait); };
  const shot = async (file) => { const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); writeFileSync(file, Buffer.from(data, 'base64')); console.log('saved', file); };
  // click the smallest visible element whose aria-label or text matches
  const click = async (text, { exact = true, nth = 0 } = {}) => {
    const p = await evaluate(`(()=>{const t=${JSON.stringify(text)},ex=${exact};
      const m=(s)=>s!=null&&(ex?s.trim()===t:s.includes(t));
      let els=[...document.querySelectorAll('body *')].filter(e=>m(e.getAttribute('aria-label'))||m(e.textContent));
      els=els.filter(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>innerHeight)return false;
        const h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return h&&(e.contains(h)||h.contains(e));});
      els=els.filter(e=>!els.some(o=>o!==e&&e.contains(o)));
      const e=els[${nth}];if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    if (!p) throw new Error('not found: ' + text);
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await sleep(700);
  };
  const text = () => evaluate('document.body.innerText');
  const close = async () => { try { await send('Browser.close'); } catch {} proc.kill(); };
  await send('Page.enable');
  return { send, evaluate, viewport, goto, shot, click, text, close };
}
