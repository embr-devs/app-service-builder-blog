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

The header's sun/moon button switches light and dark themes. It follows the system
preference until a reader makes a choice, then stores that choice locally in their
browser. Text and syntax highlighting adapt together; no account or server storage
is involved. Reading remains available with JavaScript disabled, using the system
color scheme; the interactive toggle is hidden.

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

### Review an unpublished draft

Drafts are excluded from ordinary development and every production build. To
inspect one without marking it published, run a separate loopback-only preview:

```bash
BLOG_PREVIEW_DRAFTS=1 npm run dev -- --port 4322
```

Open `/posts/<draft-slug>.html` at the printed URL. Draft preview displays a warning
and noindex metadata. It is development-only: even with this environment variable
set, `npm run build` and Builder packaging exclude drafts. Keep this private and
stop the review server when finished.

## Author profiles

An author or editor adds the profile **once** in `src/data/authors.ts`; every post
then references its ID. Required fields are `name` and `initials`. Optional fields
are `role`, `photo`, `linkedin`, and `github`.

```ts
"your-author-id": {
  name: "Your approved display name",
  initials: "YA",
  role: "Your approved role", // optional
  photo: "/assets/authors/your-author-id.webp", // optional; commit the file
}
```

This is a template, not an identity to publish unchanged. Store an author-supplied,
publication-approved headshot in `public/assets/authors/`; supported extensions are
JPEG, PNG, WebP, AVIF, and SVG. Use a square, reasonably compressed image and review
the circular crop. The build checks the local file exists. Photos are not scraped
from LinkedIn or hotlinked from GitHub; initials are shown when `photo` is omitted.

Add `linkedin` or `github` only when the author supplies the actual profile URL.
Accepted formats are direct HTTPS LinkedIn `/in/<profile>` URLs on `linkedin.com`
or `www.linkedin.com`, and GitHub `https://github.com/<username>` URLs. Queries,
fragments, credentials, remote photo URLs, and other social-link hosts fail validation.
Omitted optional fields create no placeholder links. A profile update applies to
all that author's articles on the next build.

## Repository authoring skills

Copilot-compatible skills live in `.github/skills/`:

- [write-builder-article](.github/skills/write-builder-article/SKILL.md): reader
  payoff, tutorial/engineering/update structures, frontmatter, author onboarding,
  original evidence-based content, draft preview, and local checks.
- [review-builder-article](.github/skills/review-builder-article/SKILL.md): editorial
  gates for value, truth, reproducibility, identity, links, privacy, accessibility,
  and publication readiness, with explicit evidence and actionable findings.

Ask Copilot, for example: "Use write-builder-article to draft a tutorial about
[your topic]" or "Use review-builder-article to review [your post path]."
The skills are also readable guides for human contributors.

New work stays `draft: true` until explicitly approved. A passing review means
ready for editorial approval, not permission to publish, push, or deploy.

## Article comments

Published articles use [Giscus](https://giscus.app), backed by public GitHub
Discussions in [embr-devs/app-service-builder-blog-comments](https://github.com/embr-devs/app-service-builder-blog-comments).
The blog's source repository stays private. No database, backend, or API secret
is added to the site.

Comments load automatically on published articles, without a button or sign-in.
The external Giscus script, styles, and iframe contact Giscus when the article loads.
Reading the article never depends on the service. The GitHub discussion
link also works without JavaScript. Posting and reactions require GitHub
authorization; replies are public and can be moderated on GitHub.

The public repository needs Discussions enabled and the Giscus GitHub App
installed for **only that repository**, with discussion write and metadata read
permissions. `src/config/comments.ts` contains the public repository/category
IDs, not credentials. It uses the Announcements category, where Giscus can
create article threads and readers cannot create unrelated top-level threads.

Each article uses its explicit `/posts/<slug>.html` path as a strict matching key,
independent of the hostname or article title. Local preview and hosted versions
share a thread; changing a published slug requires a discussion migration.
Loading a new article does not create a thread: Giscus creates it on the first
comment or reaction. Do not post test comments without approval.

Comments follow the blog's light/dark selection. Network failures display a retry
action and leave the GitHub link available. Draft previews do not include the
widget or discussion links. A Giscus sign-in callback automatically resumes the
widget so its client can finish authorization and remove the session URL parameter.

Once the hosted origin is known, maintain an origin allowlist in `giscus.json`
in the **public comments repository**, retaining loopback origins only if local
comment testing is wanted. Do not post secrets, personal data, or private
diagnostic logs in public discussions.

## Pull request checks

[Blog validation](.github/workflows/validate.yml) runs on pull requests targeting
`main`, pushes to `main`, and manual dispatch. Its single stable check name is
**Blog validation**.

It installs the lockfile with Node.js 22, checks types/content, runs the regression
tests, builds the actual Builder artifact, and verifies generated routes, links,
anchors, and draft exclusion. The build deliberately sets the development draft
flag to prove it cannot publish drafts in production. The workflow has read-only
repository permissions and does not deploy anything.

**CI is currently advisory.** The repository remains private and `main` is not
protected: GitHub rejected branch protection because private organization repos
need an eligible GitHub Team or Enterprise plan. Contributors should use pull
requests and wait for **Blog validation** to pass, but GitHub does not currently
block a merge or direct push.

When an eligible plan is available, protect `main` with this required check,
require branches to be up to date and changes to come through pull requests, and
enforce the rule for administrators. The workflow file alone does not enforce
these settings. Editorial approval and the article review skill remain necessary;
CI cannot judge a post's value or verify every product claim.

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

**Builder staging preview:**
https://app-service-builder-blog-0444ff3f.app.westus2.staging.builderapps.dev/

The blog is deployed from this private repository's `main` branch in Demo Three
Subscription, resource group `rg-azure-app-service-builder-blog`, Builder location
`westus2stage`. Builder's non-secret `SITE_URL` variable supplies the actual HTTPS
origin for canonical and social-image URLs. GitHub validation does not deploy;
releases currently require an explicit Builder deployment of a committed revision.

This is a development/test preview with labeled demo articles and placeholder
destinations, not a production launch. Before production, replace demo material,
confirm the final origin and resource URLs, and qualify the production target.

## Assets and structure

| Location | Purpose |
| --- | --- |
| `src/content/posts/` | Markdown/MDX writing |
| `src/config/site.ts` | Identity and pending external destinations |
| `src/data/` | Author and topic registries |
| `.github/skills/` | Article drafting and publication-readiness guidance |
| `.github/workflows/validate.yml` | Automated, currently advisory pull request validation |
| `public/assets/authors/` | Author-supplied local photos, when provided |
| `src/pages/` | Static publication routes |
| `src/styles/global.css` | Shared design tokens and responsive layouts |
| `public/assets/brand/` | Original supplied App Service Builder SVG |
| `public/assets/illustrations/` | Original demo artwork |
| `scripts/stage-builder.mjs` | Safe Builder artifact staging |
| `scripts/verify-output.mjs` | Generated-file, link, anchor, and draft checks |

The App Service Builder symbol was supplied by the project owner and is retained
unaltered. No logo license or right of redistribution is implied. Demo writing and
illustrations were authored for this site; AKS blog content and imagery are not copied.
