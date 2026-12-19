// 관리자 게시글 목록용: 빌드 시점의 전체 글 목록 (/posts-index.json)
import { BOARDS } from '../data/boards.js';
import { getBoardPosts, postIdx, fmtDate } from '../lib/posts.js';

export async function GET() {
  const out = [];
  for (const board of Object.keys(BOARDS)) {
    for (const p of await getBoardPosts(board)) {
      out.push({ board, idx: postIdx(p), title: p.data.title, category: p.data.category || '', color: p.data.categoryColor || '', date: fmtDate(p.data.date), source: p.source });
    }
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
}
