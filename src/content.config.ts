import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// 게시글: src/content/posts/<게시판>/<글번호>/index.md
const posts = defineCollection({
  loader: glob({
    pattern: '*/*/index.md',
    base: './src/content/posts',
    generateId: ({ entry }) => entry.replace(/\/index\.md$/, ''), // 예: "event/176984446"
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      board: z.string(),
      boardName: z.string().optional(),
      category: z.string().optional(),
      categoryColor: z.string().optional(),
      author: z.string().optional(),
      thumbnail: image().optional(),
      attachments: z.array(z.object({ name: z.string(), file: z.string() })).optional(),
      imwebIdx: z.coerce.string().optional(),
      imwebUrl: z.string().optional(),
    }),
});

export const collections = { posts };
