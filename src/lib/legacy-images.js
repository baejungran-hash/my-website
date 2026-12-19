// 관리자 페이지에서 고친 "기존 아임웹 글"의 이미지 주소를 빌드할 때마다 다시 만들어요.
// 고친 글에는 /_astro/f9bef6a39b24e.bCTOHL4l_1GLHOc.webp 처럼 그때 빌드의 주소가 저장되는데,
// 이 주소는 Astro 버전이나 기본 경로(base)가 바뀌면 달라질 수 있어요.
// 그래서 파일 이름 앞부분(f9bef6a39b24e)으로 저장소에 있는 원본 이미지를 찾아 새 주소로 바꿔요.
import { getImage } from 'astro:assets';

const files = import.meta.glob('/src/content/posts/**/*.{png,jpg,jpeg,gif,webp,PNG,JPG,JPEG,GIF,WEBP}');
const byName = new Map();
for (const path of Object.keys(files)) {
  const name = path.split('/').pop().split('.')[0];
  if (!byName.has(name)) byName.set(name, path);
}

const IMG_SRC = /(<img\b[^>]*?\bsrc=")([^"]*\/_astro\/([^/".]+)\.[^"]*)(")/g;

export async function fixLegacyImages(html) {
  if (!html || !html.includes('/_astro/')) return html;
  const found = new Map();
  for (const m of html.matchAll(IMG_SRC)) {
    const name = m[3];
    if (found.has(name) || !byName.has(name)) continue;
    const mod = await files[byName.get(name)]();
    const img = mod.default;
    const out = await getImage({ src: img, width: Math.min(img.width, 1600), format: 'webp' });
    found.set(name, out.src);
  }
  return html.replace(IMG_SRC, (all, pre, _src, name, post) => (found.has(name) ? pre + found.get(name) + post : all));
}
