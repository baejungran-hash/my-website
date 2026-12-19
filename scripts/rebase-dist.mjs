// 하위 경로 배포용: dist/ 안의 '/'로 시작하는 내부 링크 앞에 BASE_PATH를 붙여요.
// 실행: BASE_PATH=/my-website node scripts/rebase-dist.mjs  (GitHub Pages 워크플로에서만 사용)
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
if (!base) process.exit(0);
const esc = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const attr = new RegExp(`((?:href|src|action|content)=["'](?:0;url=)?)/(?!/|${esc.slice(1)}/|${esc.slice(1)}["'])`, 'g');
const srcset = /srcset="([^"]+)"/g;

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

let n = 0;
for await (const f of walk(path.resolve('dist'))) {
  const html = await readFile(f, 'utf8');
  const out = html
    .replace(attr, `$1${base}/`)
    .replace(srcset, (m, v) => `srcset="${v.replace(new RegExp(`(^|,\\s*)/(?!${esc.slice(1)}/)`, 'g'), `$1${base}/`)}"`);
  if (out !== html) { await writeFile(f, out); n++; }
}
console.log(`rebase: ${n} files -> ${base}`);
