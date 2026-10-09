# App Service Builder Blog

A Git-authored engineering publication built with Astro, TypeScript, and MDX.
All branding and original illustrations are stored locally. The site generates
static HTML; it has no database, server process, analytics, or external font service.

## Run locally

Use **Node.js 22.12 or newer**.

```bash
npm ci
npm run dev
```

Open `http://localhost:4321/`. Editing posts, configuration, or styles updates the
local preview. Archive search works in both development and the built site.

For the generated website:

```bash
npm run check
npm test
npm run build
npm run verify:output
npm run preview
```

The preview command prints its local URL. If a port is already occupied, Astro may
select another one; use the URL printed in your terminal.

## Write a post

Add a `.md` or `.mdx` file under `src/content/posts/`. Its filename becomes the
article slug; use lowercase words separated by single hyphens, without nested folders.

```yaml
---
title: "Your article title"
summary: "A useful, short description of what the reader will learn."
date: 2026-10-09
author: demo-editor
tags: [engineering, tutorials]
featured: false
draft: true
demo: true
image: workflow
---
```

This frontmatter is an example, not a real author/date assignment. For real writing,
add the author to `src/data/authors.ts`, use the actual publication date, and set
`demo: false`. Set `draft: false` when the post should be included in the build.

- A draft has **no public article route** and is excluded from homepage, archive,
  topics, and search. `unpublished-example.md` is a draft regression fixture.
- At most one published post may have `featured: true`. Without a featured post,
  the homepage uses the newest published article.
- Topics are defined in `src/data/topics.ts`. Unknown authors, unknown/duplicate
  tags, invalid dates, and malformed route slugs fail validation.
- `image` is optional. Current original illustrations are `manifest`, `workflow`,
  and `layers`, in `public/assets/illustrations/`. To introduce another illustration,
  extend the content schema's image enum and article alt-text mapping.
- Markdown headings generate article navigation. Fenced code blocks are
  syntax-highlighted and get accessible copy controls when JavaScript and secure
  clipboard access are available.
- MDX supports richer article markup; see `a-small-manifest.mdx` for a callout.

Demo articles are labeled in listings and reading pages. Pages containing demo
content are marked `noindex, nofollow`. Replace the sample content rather than
presenting it as a real announcement.

## Fill in pending links

Edit `src/config/site.ts`, the single registry for resource, product, and footer links.
Pending entries have **no URL** and render with a non-clickable "Coming soon" label.

Once a destination is confirmed, replace `status: "pending"` with:

```ts
status: "ready",
href: "https://your-confirmed-destination.example/",
```

The address above is illustrative; do not use it as a real destination. No private
source-repository URL or staging documentation address is automatically treated
as a public resource.

Site identity is in the same configuration module. Set the actual origin through
the shell environment when it is known:

```bash
SITE_URL=https://your-confirmed-blog-domain.example npm run build
```

Without `SITE_URL`, no invented canonical domain or absolute social-image URL is
emitted. `.env.example` documents this optional environment setting; the Astro
configuration reads the process environment, not `.env` files automatically.

## Builder packaging

The root `builder.yaml` declares one static Node build, mounted at `/`. It runs:

```bash
npm ci
npm run build:builder
```

`build:builder` builds the normal site, then copies **only** its public output into
`$DESTINATION_DIR/dist`. `DESTINATION_DIR` is supplied by Builder. For a local
packaging check, choose a fresh absolute directory outside this repository:

```bash
DESTINATION_DIR=/absolute/path/to/fresh-build-output npm run build:builder
npm run verify:output -- /absolute/path/to/fresh-build-output/dist
```

The staging script rejects missing, relative, unsafe, overlapping, or previously
populated output destinations. No source tree, dependency directory, environment
file, or runtime process is published.

Pages intentionally use file paths such as `/posts/a-small-manifest.html` and
`/topics/engineering.html`. The checked-in Builder static router serves exact files
and directory prefixes; do not remove `.html` based on an assumed directory-index
rewrite. Its extensionless SPA fallback is not a general custom-404 contract.
`404.html` provides the local not-found experience.

**No Builder deployment is included.** Before deploying later, qualify a build
environment that provides the required Node toolchain, confirm the production
origin and resource URLs, and replace demo material. Build compatibility does not
guarantee a selected preview target's availability or production suitability.

## Assets and structure

| Location | Purpose |
| --- | --- |
| `src/content/posts/` | Markdown/MDX writing |
| `src/config/site.ts` | Identity and pending external destinations |
| `src/data/` | Author and topic registries |
| `src/pages/` | Static publication routes |
| `src/styles/global.css` | Shared design tokens and responsive layouts |
| `public/assets/brand/` | Original supplied App Service Builder SVG |
| `public/assets/illustrations/` | Original demo artwork |
| `scripts/stage-builder.mjs` | Safe Builder artifact staging |
| `scripts/verify-output.mjs` | Generated-file, link, anchor, and draft checks |

The App Service Builder symbol was supplied by the project owner and is retained
unaltered. No logo license or right of redistribution is implied. Demo writing and
illustrations were authored for this site; AKS blog content and imagery are not copied.
