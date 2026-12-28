import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { renderOgImage } from "../../../lib/og-image";

// frontmatter で ogImage を指定していない記事の分だけ生成する
export const getStaticPaths = (async () => {
  const posts = await getCollection("blog", ({ data }) => !data.ogImage);
  return posts.map(post => ({
    params: { slug: post.id },
    props: { title: post.data.title },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ title: string }> = async ({ props }) =>
  new Response(new Uint8Array(await renderOgImage(props.title)), {
    headers: { "Content-Type": "image/png" },
  });
