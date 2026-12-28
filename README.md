# ctes091x.net

ctes091x's personal website built with Astro.

[https://ctes091x.net](https://ctes091x.net)

```bash
# Install dependencies
npm install
# Start local dev server
npm run dev
# Start local dev server and open to local network
npm run dev -- --host
```

## OGP images
Posts without `ogImage` in their frontmatter get one generated from the title at build time (`/blog/<slug>/og.png`, see [src/lib/og-image.ts](./src/lib/og-image.ts)).

Optional frontmatter for generated images:

```yaml
ogFrame: mma               # overlay src/assets/og/mma.svg (1200x630, transparent except for the frame)
ogBackground: ./photo.jpg  # relative to the post; blurred and whitened automatically
```

## License
All articles on my website are licensed under [CC BY-SA](./LICENSE-CC-BY-SA), and source code is licensed under [MIT License](./LICENSE-MIT)

