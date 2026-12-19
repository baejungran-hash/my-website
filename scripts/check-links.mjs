// 빌드 결과(dist/)의 모든 페이지에서 내부 링크와 이미지가 실제로 있는지 검사
// 실행: npm run build && node scripts/check-links.mjs
import { readdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';

const DIST = path.resolve('dist');
const exists = (p) => access(p).then(() => true, () => false);

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

async function resolves(url) {
  const clean = decodeURIComponent(url.split(/[?#]/)[0]);
  const p = path.join(DIST, clean);
  return (await exists(p)) && !(clean.endsWith('/') || !path.extname(clean))
    ? true
    : (await exists(path.join(p, 'index.html'))) || (await exists(p + '.html')) || (await exists(p) && path.extname(clean) !== '');
}

let pages = 0;
const broken = new Map();
const external = new Set();
for await (const file of walk(DIST)) {
  pages++;
  const html = await readFile(file, 'utf8');
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = m[1];
    if (/^(https?:)?\/\//.test(url)) { external.add(url.replace(/^https?:\/\/([^/]+).*/, '$1')); continue; }
    if (!url.startsWith('/') || url.startsWith('//')) continue;
    if (!(await resolves(url))) {
      const from = '/' + path.relative(DIST, file).replace(/\\/g, '/');
      if (!broken.has(url)) broken.set(url, from);
    }
  }
}
console.log(`페이지 ${pages}개 검사`);
console.log(`외부 도메인: ${[...external].sort().join(', ')}`);
if (broken.size) {
  console.log(`깨진 내부 링크 ${broken.size}개:`);
  for (const [u, f] of broken) console.log(`  ${u}  (처음 발견: ${f})`);
  process.exitCode = 1;
} else console.log('깨진 내부 링크 없음');
