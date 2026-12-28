import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blogCollection = defineCollection({
  loader: glob({ pattern: "**/index.md", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    author: z.string(),
    pubDate: z.date(),
    modDate: z.date().optional(),
    /** OGP 画像の URL。指定すると自動生成しない */
    ogImage: z.string().optional(),
    /** 自動生成する OGP 画像の枠。src/assets/og/ のファイル名 (拡張子なし) */
    ogFrame: z.string().optional(),
    /** 自動生成する OGP 画像の背景。記事からの相対パス */
    ogBackground: z.string().optional(),
    description: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().optional(),
  }),
});

export const collections = {
  blog: blogCollection,
};
