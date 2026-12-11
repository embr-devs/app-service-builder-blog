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
npm run posts:check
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

The homepage intro video, poster, and English captions are served from Azure
Front Door; no video assets are uploaded with the blog. Their versioned URLs live
in `src/components/IntroFeature.astro`. Publish replacements under a new version
and update all three URLs together. Media CORS allows
`https://builder.appservice.azure.com`; playback and captions on localhost or
other preview origins require those origins to be allowed by the media host.

Article covers and body images open in an enlarged viewer when clicked or
activated with Enter or Space. Use the zoom controls to inspect details, scroll
to explore a zoomed image, and select Fit to reset. Close the viewer with Escape,
the Close button, or the backdrop. Images inside links keep their original link
behavior; no extra Markdown is needed.

Drafts can be incomplete. Once an article sets `draft: false`, validation
requires:

- A cover `image` with alt text, and a `summary` of 50–220 characters (aim for
  50–200).
- No H1 in the body (the layout renders the title) and no skipped heading
  levels; start sections at H2.
- Alt text on every body image, and each image stored in that article's `media/`
  folder.
- At least 120 words of body text.

The repository includes Copilot skills in `.github/skills/` for writing articles,
reviewing them, and creating cover images. [`DESIGN.md`](DESIGN.md) defines the
visual standards.

## Contributing

All changes go through a pull request to `main`. Before a pull request can
merge, it needs:

- A passing **Blog validation** check, which also scans the pull request's
  commits for secrets with [gitleaks](https://github.com/gitleaks/gitleaks).
- An approval from someone with write access to the repository.

Merging to `main` deploys the site.

To report problems with App Service Builder itself or to request features, use
[microsoft/azure-app-service-builder](https://github.com/microsoft/azure-app-service-builder/issues).
