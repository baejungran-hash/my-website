// 아임웹(welcome-cd.imweb.me) 전체 백업 스크립트
// 실행: node scripts/migrate-imweb.mjs
//
// 결과물 (backup/ 폴더)
//   src/content/posts/<게시판>/<글번호>/index.md      제목·날짜·썸네일 + 본문(Markdown)
//   src/content/posts/<게시판>/<글번호>/original.html 아임웹 원본 본문 HTML (이미지 경로는 로컬로 교체)
//   src/content/posts/<게시판>/<글번호>/*.jpg|png ... 본문·썸네일 이미지
//   backup/pages/<페이지>/page.html               고정 페이지 본문 (스크립트 제거, 이미지 로컬화)
//   backup/manifest.json                          게시판별 글 수, 실패 목록

import * as cheerio from 'cheerio';
import TurndownService from 'turndown';
import { mkdir, writeFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const ORIGIN = 'https://welcome-cd.imweb.me';
const OUT = path.resolve('backup');
const POSTS = path.resolve('src/content/posts'); // 게시글은 사이트 콘텐츠 폴더에 바로 저장
const UA = 'Mozilla/5.0 (site backup)';

const BOARDS = {
  event: '문화 / 행사',
  education: '교육 / 포럼',
  Registerevent: '행사 등록 신청',
  CheongdoNews: '청도 살이 뉴스',
  tips: '청도 살이 꿀팁',
  CheongdoEats: '주민 추천 맛집',
  work: '청도 일해보기',
  Stay: '청도 살아보기',
  41: '청도 체험후기',
  cd_people: '청도 사람들',
};

const PAGES = {
  home: '/',
  AboutCheongdo: '/AboutCheongdo',
  '54Kilometers': '/54Kilometers',
  ViewCalendar: '/ViewCalendar',
  CheongdoLinks: '/CheongdoLinks',
  OpenChats: '/OpenChats',
  wannaknowmore: '/wannaknowmore',
  iwannalivecd: '/iwannalivecd',
  Registerevent: '/Registerevent',
  shop: '/shop',
  'shop_view-17': '/shop_view/?idx=17',
  'shop_view-18': '/shop_view/?idx=18',
  'shop_view-19': '/shop_view/?idx=19',
};

// 이용약관·개인정보처리방침은 팝업(POST)으로만 내려옴
const LEGAL = { policy: '/dialog/policy.cm', privacy: '/dialog/privacy.cm' };

const failures = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchRetry(url, as = 'text', tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return as === 'buffer' ? Buffer.from(await res.arrayBuffer()) : await res.text();
    } catch (e) {
      if (i === tries) throw new Error(`${url}: ${e.message}`);
      await sleep(800 * i);
    }
  }
}

const exists = (p) => access(p).then(() => true, () => false);

// 아임웹 이미지 주소인지
const isImwebAsset = (u) => /^(https?:)?\/\/(cdn|cdn-optimized|vendor-cdn)\.imweb\.me\//.test(u);

// 이미지 하나를 dir에 저장하고 파일명 반환 (같은 주소는 한 번만)
async function saveAsset(url, dir, cache) {
  if (url.startsWith('//')) url = 'https:' + url;
  const clean = url.replace(/&amp;/g, '&');
  if (cache.has(clean)) return cache.get(clean);
  const base = decodeURIComponent(clean.split('?')[0].split('/').pop() || 'file');
  let name = base.replace(/[^\w.\-가-힣]/g, '_');
  if (!/\.\w{2,5}$/.test(name)) name += '.bin';
  if ([...cache.values()].includes(name)) {
    name = createHash('md5').update(clean).digest('hex').slice(0, 6) + '-' + name;
  }
  cache.set(clean, name);
  const file = path.join(dir, name);
  if (!(await exists(file))) {
    try {
      await writeFile(file, await fetchRetry(clean, 'buffer'));
    } catch (e) {
      failures.push({ type: 'asset', url: clean, dir: path.relative(OUT, dir), error: e.message });
      cache.set(clean, clean); // 실패하면 원래 주소 유지
      return clean;
    }
  }
  return name;
}

// HTML 조각 안의 아임웹 이미지(img, 배경, 링크)를 모두 받아서 로컬 경로로 교체
async function localizeHtml($, root, dir, cache) {
  for (const el of $(root).find('img, source, a, [style], [data-src], [data-original], [data-bg]').toArray()) {
    for (const attr of ['src', 'data-src', 'data-original', 'data-bg', 'srcset', 'href']) {
      const v = $(el).attr(attr);
      if (!v) continue;
      if (attr === 'srcset') {
        const first = v.split(',')[0].trim().split(' ')[0];
        if (isImwebAsset(first)) $(el).attr('srcset', await saveAsset(first, dir, cache));
      } else if (isImwebAsset(v) && (attr !== 'href' || /\.(jpe?g|png|gif|webp|svg|pdf|hwp|docx?|xlsx?|pptx?|zip)(\?|$)/i.test(v))) {
        $(el).attr(attr, await saveAsset(v, dir, cache));
      }
    }
    const style = $(el).attr('style');
    if (style && style.includes('url(')) {
      let s = style;
      for (const m of style.matchAll(/url\((?:&quot;|["'])?([^"')&]+)(?:&quot;|["'])?\)/g)) {
        if (isImwebAsset(m[1])) s = s.replace(m[1], await saveAsset(m[1], dir, cache));
      }
      $(el).attr('style', s);
    }
  }
}

const turndown = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-' });
turndown.keep(['iframe', 'video', 'table']);

const yaml = (v) => JSON.stringify(v ?? '');

// ---------- 게시판 ----------

async function listBoard(board) {
  const posts = new Map(); // idx -> 목록 썸네일
  for (let page = 1; page < 100; page++) {
    const html = await fetchRetry(`${ORIGIN}/${board}/?page=${page}`);
    const $ = cheerio.load(html);
    let added = 0;
    // 글 링크는 <a href> 또는 onclick="location.href='...'" 두 가지 형태로 있음
    $(`[href*="bmode=view"], [onclick*="bmode=view"]`).each((_, a) => {
      const raw = $(a).attr('href')?.includes('bmode=view') ? $(a).attr('href') : $(a).attr('onclick');
      const href = (raw.match(/['"]?([^'"]*bmode=view[^'"]*)/) || [])[1] || '';
      const m = href.match(/idx=(\d+)/);
      if (!m) return;
      // 다른 게시판 위젯의 링크는 제외
      if (/^\/?[\w-]+\/?\?/.test(href) && !href.replace(/^\//, '').startsWith(board + '/')) return;
      if (!posts.has(m[1])) {
        let thumb = null;
        let card = $(a);
        for (let i = 0; i < 6 && !thumb; i++) {
          if (i > 0) card = card.parent();
          const img = card.find('img').attr('src');
          const bg = (card.find('[style*="url("]').attr('style') || '').match(/url\((?:&quot;|["'])?([^"')&]+)/);
          thumb = (img && isImwebAsset(img) && img) || (bg && bg[1]) || null;
        }
        posts.set(m[1], thumb);
        added++;
      }
    });
    if (!added) break;
    await sleep(300);
  }
  return posts;
}

async function backupPost(board, idx, listThumb) {
  const dir = path.join(POSTS, String(board), idx);
  await mkdir(dir, { recursive: true });
  const url = `${ORIGIN}/${board}/?bmode=view&idx=${idx}&t=board`;
  const $ = cheerio.load(await fetchRetry(url));
  const view = $('.board_view').first();
  if (!view.length) throw new Error('본문을 찾지 못함 (비공개 글일 수 있음)');

  // 분류(카테고리)는 제목 안의 <span class="category">에 들어 있음 (예: 맛집 게시판 "한식")
  const tit = view.find('.view_tit').first().clone();
  const catEl = tit.find('.category').first();
  const category = catEl.text().trim();
  const categoryColor = (catEl.attr('style') || '').match(/color:\s*(#[0-9a-fA-F]{3,6})/)?.[1] || '';
  tit.find('.category').remove();
  const title = tit.text().trim();
  const date = $('meta[property="article:published_time"]').attr('content') || '';
  const author = $('meta[property="og:article:author"]').attr('content') || '';
  const ogImage = $('meta[property="og:image"]').attr('content');

  const cache = new Map();
  const body = view.find('.board_txt_area').first();
  body.find('.file_area').remove();
  // 첨부 파일
  const files = [];
  for (const a of view.find('.file_area a, a[href*="download"]').toArray()) {
    const href = $(a).attr('href');
    if (href && isImwebAsset(href)) files.push({ name: $(a).text().trim(), file: await saveAsset(href, dir, cache) });
  }
  await localizeHtml($, body, dir, cache);
  const bodyHtml = (body.children().length === 1 ? body.children().first().html() : body.html())?.trim() || '';

  let thumbnail = '';
  const thumbSrc = listThumb || (ogImage && isImwebAsset(ogImage) ? ogImage : null);
  if (thumbSrc) {
    const t = await saveAsset(thumbSrc, dir, cache);
    if (!/^https?:/.test(t)) thumbnail = './' + t;
  }

  const md = [
    '---',
    `title: ${yaml(title)}`,
    `date: ${yaml(date)}`,
    `board: ${yaml(String(board))}`,
    `boardName: ${yaml(BOARDS[board])}`,
    category ? `category: ${yaml(category)}` : null,
    categoryColor ? `categoryColor: ${yaml(categoryColor)}` : null,
    author ? `author: ${yaml(author)}` : null,
    thumbnail ? `thumbnail: ${yaml(thumbnail)}` : null,
    files.length ? `attachments: ${JSON.stringify(files)}` : null,
    `imwebIdx: ${idx}`,
    `imwebUrl: ${yaml(url)}`,
    '---',
    '',
    // Astro가 이미지를 찾을 수 있도록 상대 경로를 ./ 로 시작
    turndown.turndown(bodyHtml).replace(/(!\[[^\]]*\]\()(?!https?:|\.\/|\/)/g, '$1./'),
    '',
  ].filter((l) => l !== null).join('\n');

  await writeFile(path.join(dir, 'index.md'), md);
  await writeFile(path.join(dir, 'original.html'), bodyHtml + '\n');
  return { idx, title, date, images: cache.size };
}

// ---------- 고정 페이지 ----------

const cssCache = new Map();

async function backupPage(name, urlPath) {
  const dir = path.join(OUT, 'pages', name);
  await mkdir(dir, { recursive: true });
  const $ = cheerio.load(await fetchRetry(ORIGIN + urlPath));
  $('script, noscript, link[rel="preload"], ._fixed_header_section ~ .modal').remove();
  const cache = new Map();
  const root = $('#doz_body').length ? $('#doz_body') : $('body');
  await localizeHtml($, root, dir, cache);
  const title = $('title').text().trim();
  // 디자인 참고용: 아임웹 CSS도 받아 두어 아임웹 없이도 원래 모양에 가깝게 열리도록 함
  const cssDir = path.join(OUT, 'pages', '_css');
  await mkdir(cssDir, { recursive: true });
  for (const link of $('link[rel="stylesheet"]').toArray()) {
    let href = $(link).attr('href') || '';
    if (href.startsWith('/') && !href.startsWith('//')) href = ORIGIN + href;
    if (!/imweb\.me\//.test(href)) continue;
    const name = await saveAsset(href, cssDir, cssCache);
    if (!/^https?:/.test(name)) $(link).attr('href', '../_css/' + name);
  }
  await writeFile(
    path.join(dir, 'page.html'),
    `<!DOCTYPE html>\n<!-- 원본: ${ORIGIN}${urlPath} | 제목: ${title} -->\n<html lang="ko"><head>${$('head').html()}\n` +
      // 아임웹 스크립트가 없으면 이미지·애니메이션 요소가 숨겨진 채로 남아서 보이게 보정
      `<style>.org_image,.animated,[data-animation],[class*="_animation"]{visibility:visible!important;opacity:1!important}</style>\n` +
      `</head>\n<body>${$.html(root)}</body></html>\n`,
  );
  // 화면 텍스트만 따로 (새 사이트 제작 시 참고용)
  const text = root.text().replace(/[\t ]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  await writeFile(path.join(dir, 'text.txt'), text + '\n');
  return { name, title, images: cache.size };
}

// ---------- 실행 ----------

async function pool(items, n, fn) {
  const results = [];
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) {
      const item = items[i++];
      results.push(await fn(item));
      await sleep(200);
    }
  }));
  return results;
}

const only = process.argv.slice(2);
const manifest = { source: ORIGIN, backedUpAt: new Date().toISOString(), boards: {}, pages: [], failures };

for (const board of Object.keys(BOARDS)) {
  if (only.length && !only.includes(board)) continue;
  const posts = await listBoard(board);
  console.log(`[${board}] 글 ${posts.size}개`);
  const done = await pool([...posts], 3, async ([idx, thumb]) => {
    try {
      const r = await backupPost(board, idx, thumb);
      console.log(`  ✓ ${idx} ${r.title} (이미지 ${r.images})`);
      return r;
    } catch (e) {
      console.log(`  ✗ ${idx} ${e.message}`);
      failures.push({ type: 'post', board, idx, error: e.message });
      return null;
    }
  });
  manifest.boards[board] = {
    name: BOARDS[board],
    listed: posts.size,
    saved: done.filter(Boolean).length,
    posts: done.filter(Boolean).sort((a, b) => b.date.localeCompare(a.date)),
  };
}

if (!only.length || only.includes('pages')) {
  for (const [name, p] of Object.entries(PAGES)) {
    try {
      const r = await backupPage(name, p);
      console.log(`[page] ✓ ${name} (이미지 ${r.images})`);
      manifest.pages.push(r);
    } catch (e) {
      console.log(`[page] ✗ ${name} ${e.message}`);
      failures.push({ type: 'page', name, error: e.message });
    }
  }
  await mkdir(path.join(OUT, 'pages', 'legal'), { recursive: true });
  for (const [name, p] of Object.entries(LEGAL)) {
    try {
      const res = await fetch(ORIGIN + p, { method: 'POST', headers: { 'User-Agent': UA, 'X-Requested-With': 'XMLHttpRequest' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await writeFile(path.join(OUT, 'pages', 'legal', `${name}.html`), await res.text());
      console.log(`[legal] ✓ ${name}`);
    } catch (e) {
      failures.push({ type: 'legal', name, error: e.message });
    }
  }
}

// 행사 달력 일정 -> src/data/calendar.json
if (!only.length || only.includes('calendar')) {
  try {
    const CAL_BOARD = 'b20260416b80b733fe4121';
    const CATEGORIES = { '93c4d80522493': '프로그램', O2T5y427Sp: '행사' };
    const res = await fetch(ORIGIN + '/ajax/calendar_data.cm', {
      method: 'POST',
      headers: { 'User-Agent': UA, 'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ board_code: CAL_BOARD, start: '2020-01-01', end: '2035-01-01' }),
    });
    const events = (await res.json()).map((e) => {
      const code = Object.keys(CATEGORIES).find((c) => e.className.includes(c));
      return { title: e.title.trim(), start: e.start, end: e.end, category: CATEGORIES[code] || '' };
    }).sort((a, b) => a.start.localeCompare(b.start));
    await writeFile(path.resolve('src/data/calendar.json'), JSON.stringify(events, null, 2) + '\n');
    console.log(`[calendar] ✓ 일정 ${events.length}개`);
    manifest.calendar = events.length;
  } catch (e) {
    failures.push({ type: 'calendar', error: e.message });
  }
}

await mkdir(OUT, { recursive: true });
await writeFile(path.join(OUT, only.length ? `manifest-${only.join('-')}.json` : 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`\n완료. 실패 ${failures.length}건`);
