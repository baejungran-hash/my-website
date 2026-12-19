import { getCollection } from 'astro:content';

// 게시판 글을 최신순으로
export async function getBoardPosts(board) {
  const all = await getCollection('posts', (p) => p.data.board === String(board));
  return all.sort((a, b) => b.data.date - a.data.date);
}

// "event/176984446" -> "176984446"
export const postIdx = (post) => post.id.split('/').pop();
export const postUrl = (post) => `/${post.data.board}/post/${postIdx(post)}`;

export const fmtDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// 제목 이미지 (src/assets/titles/*.png)
const titles = import.meta.glob('../assets/titles/*.png', { eager: true, import: 'default' });
export const titleImage = (name) => (name ? titles[`../assets/titles/${name}.png`] : undefined);
