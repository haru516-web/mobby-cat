import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Run node --experimental-strip-types tools/build-maker-match.mjs after changing cat art.
// Requires ffmpeg on PATH.
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(process.argv[2] || join(here, '..'));
const source = resolve(process.argv[3] || join(root, 'app/src/features/maker'));
const { photoMatchSource } = await import(pathToFileURL(join(source, 'photoMatch.ts')).href);
const { matchDescribe } = new Function(photoMatchSource + ';return {matchDescribe}')();
const catalog = JSON.parse(readFileSync(join(source, 'catalog.json'), 'utf8'));
const run = promisify(execFile);
const entries = new Array(catalog.length);
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  for (;;) {
    const i = next++;
    if (i >= catalog.length) return;
    const id = catalog[i].id;
    const { stdout } = await run('ffmpeg', [
      '-v', 'error', '-i', join(root, 'app/assets/cats', id + '.webp'),
      '-vf', 'scale=112:112', '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1',
    ], { encoding: 'buffer', maxBuffer: 1024 * 1024, windowsHide: true });
    if (stdout.length !== 112 * 112 * 4) throw Error('Unexpected image size: ' + id);
    const descriptor = matchDescribe(stdout, 112, 112, false);
    if (!descriptor || descriptor.length !== 36) throw Error('No descriptor: ' + id);
    entries[i] = [id, descriptor];
  }
}));
writeFileSync(join(source, 'matchCatalog.json'),
  '{\n' + entries.map(([id, values]) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(values)).join(',\n') + '\n}\n');
console.log('Wrote ' + entries.length + ' cat descriptors.');
