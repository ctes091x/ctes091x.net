import { dirname, join } from "node:path";
import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from "astro";
import { getCollection } from "astro:content";
import { renderOgImage } from "../../../lib/og-image";

// frontmatter で ogImage を指定していない記事の分だけ生成する
export const getStaticPaths = (async () => {
  const posts = await getCollection("blog", ({ data }) => !data.ogImage);
  return posts.map(post => ({
    params: { slug: post.id },
    props: {
      title: post.data.title,
      frame: post.data.ogFrame,
      background: post.data.ogBackground && join(dirname(post.filePath!), post.data.ogBackground),
    },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = async ({ props }) =>
  new Response(new Uint8Array(await renderOgImage(props)), {
    headers: { "Content-Type": "image/png" },
  });
