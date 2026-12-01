# App Service Builder Blog

Source for the [App Service Builder blog](https://builder.appservice.azure.com/blog/):
engineering articles, release notes, and the public roadmap for
[App Service Builder](https://builder.appservice.azure.com/).

The site is built with [Astro](https://astro.build/), TypeScript, and Markdown,
with a small Node.js API for article view counts and feature-request voting.
It's hosted on App Service Builder.

## Run locally

Requires Node.js 22.12 or newer.

```bash
npm ci
npm run dev
```

Open `http://localhost:4321/`.

Before opening a pull request, run the same checks as CI:

```bash
npm run check
npm test
npm run build
npm run verify:output
```

## Content

| Content | Location |
|---|---|
| Articles | `src/content/posts/YYYY/MM/<slug>/index.md` (images go in a `media/` folder next to the article) |
| Release notes | `src/content/release-notes/` |
| Roadmap | `src/content/roadmap.json` |
| Authors | `src/data/authors.ts` (photos go in `public/assets/authors/`) |
| Topics | `src/data/topics.ts` |
| Site and footer links | `src/config/site.ts` |

New articles and release notes default to `draft: true` and aren't published
until a reviewed pull request sets `draft: false` and merges to `main`.

To preview drafts locally, run `BLOG_PREVIEW_DRAFTS=1 npm run dev`.

The repository includes Copilot skills in `.github/skills/` for writing articles,
reviewing them, and creating cover images. [`DESIGN.md`](DESIGN.md) defines the
visual standards.

## Contributing

All changes go through a pull request to `main`. Before a pull request can
merge, it needs:

- A passing **Blog validation** check.
- An approval from a code owner listed in [`.github/CODEOWNERS`](.github/CODEOWNERS).

Merging to `main` deploys the site.

To report problems with App Service Builder itself or to request features, use
[microsoft/azure-app-service-builder](https://github.com/microsoft/azure-app-service-builder/issues).
