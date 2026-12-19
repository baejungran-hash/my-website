import { getCollection } from 'astro:content';
import sanitizeHtml from 'sanitize-html';
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_READY } from '../data/supabase.js';

// ---------------------------------------------------------------
// 게시글은 두 곳에서 와요.
//  1) 저장소 마크다운 (src/content/posts) - 아임웹에서 옮겨 온 글
//  2) Supabase posts 테이블 - 운영진이 사이트에서 쓰거나 고친 글
// 같은 글번호(idx)가 Supabase 에 있으면 그쪽이 우선이고, is_deleted 면 숨겨요.
// 빌드할 때 한 번 읽어서 정적 페이지로 만들어요. (글을 저장하면 Vercel 이 다시 빌드)
// ---------------------------------------------------------------

let dbCache;
async function fetchDbPosts() {
  if (!SUPABASE_READY) return [];
  if (!dbCache) {
    dbCache = fetch(`${SUPABASE_URL}/rest/v1/posts?select=*&order=published_at.desc`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error(`Supabase posts ${r.status}`);
        return r.json();
      })
      .catch((e) => {
        // 테이블을 아직 안 만들었으면 마크다운 글만으로 빌드
        console.warn('[posts] Supabase 글을 읽지 못했어요:', e.message);
        return [];
      });
  }
  return dbCache;
}

const SANITIZE = {
  allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'iframe', 'figure', 'figcaption', 'u', 's', 'span']),
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    img: ['src', 'alt', 'width', 'height', 'loading', 'srcset', 'sizes', 'decoding'],
    iframe: ['src', 'width', 'height', 'allowfullscreen', 'frameborder', 'allow'],
    a: ['href', 'target', 'rel'],
    '*': ['class', 'style'],
  },
  allowedIframeHostnames: ['www.youtube.com', 'youtube.com', 'player.vimeo.com', 'www.google.com', 'map.naver.com'],
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
};

function fromDb(row, legacyPost) {
  return {
    id: `${row.board}/${row.idx}`,
    source: 'db',
    html: sanitizeHtml(row.content_html || '', SANITIZE),
    data: {
      title: row.title,
      date: new Date(row.published_at),
      board: row.board,
      category: row.category || undefined,
      categoryColor: row.category_color || undefined,
      author: row.author || undefined,
      // 새 썸네일이 없으면 원래 글의 썸네일을 그대로
      thumbnail: row.thumbnail_url || legacyPost?.data.thumbnail,
    },
  };
}

// 게시판 글을 최신순으로
export async function getBoardPosts(board) {
  board = String(board);
  const [md, db] = await Promise.all([
    getCollection('posts', (p) => p.data.board === board),
    fetchDbPosts(),
  ]);
  const rows = db.filter((r) => r.board === board);
  const byIdx = new Map(rows.map((r) => [String(r.idx), r]));
  const mdByIdx = new Map(md.map((p) => [postIdx(p), p]));

  const list = md.filter((p) => !byIdx.has(postIdx(p))).map((p) => Object.assign(p, { source: 'md' }));
  for (const r of rows) {
    if (r.is_deleted) continue;
    list.push(fromDb(r, mdByIdx.get(String(r.idx))));
  }
  return list.sort((a, b) => b.data.date - a.data.date);
}

// "event/176984446" -> "176984446"
export const postIdx = (post) => post.id.split('/').pop();
export const postUrl = (post) => `/${post.data.board}/post/${postIdx(post)}`;

export const fmtDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// 제목 이미지 (src/assets/titles/*.png)
const titles = import.meta.glob('../assets/titles/*.png', { eager: true, import: 'default' });
export const titleImage = (name) => (name ? titles[`../assets/titles/${name}.png`] : undefined);
