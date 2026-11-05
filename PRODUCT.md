# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Product Purpose

A Git-authored App Service Builder blog for sharing engineering articles and
practical learning material. It runs locally and on a qualified Builder staging target.

## Capabilities and Constraints

Astro, TypeScript, and Markdown/MDX; static HTML with explicit `.html` page URLs.
Homepage, articles, searchable archive, topics, and resource navigation. No CMS,
newsletter, or full analytics suite. A small Node/PostgreSQL backend counts article
views. Builder packaging uses `builder.yaml`
and stages built output beneath `DESTINATION_DIR`.

Repository skills guide drafting and evidence-based editorial review. Authors
have shared profiles with initials or local photos, optional roles, and optional
LinkedIn/GitHub links. A loopback development-only draft preview supports review;
production builds always exclude unpublished articles.

Approved articles can optionally use a timezone-aware `publishAt` timestamp.
Drafts remain private regardless of scheduling. A gated hourly workflow compares
due articles with a published-only manifest and requests a fresh Builder build
when necessary, preserving native auto-deploy. Static and API builds share
`BLOG_PUBLICATION_CUTOFF`. Unattended operation requires separately approved OIDC
access, app-scoped Contributor, configuration, and live qualification; code alone
does not enable it. Publication follows successful deployment, not an exact clock
instant. See README scheduling and recovery guidance.

Light and dark reading themes follow the system initially and remember a reader's
explicit browser-local selection. The blog stores no server-side theme preference;
the comments widget receives its current display theme.

Published article comments use Giscus and a separate public GitHub Discussions
repository; the blog source stays private. The widget loads automatically,
follows the reading theme, and is absent from unpublished draft previews.
Anyone can read comments without signing in. Posting and reactions are public
and require GitHub authorization.

Published articles also show approximate PostgreSQL-backed views via the same-origin
Builder API. A view is deduplicated by article/browser session/UTC day, not unique
people. Drafts and local previews do not auto-count. Storage failures never block
the article or display a fabricated zero. No raw IPs or geolocation are collected
by this feature. Staging password authentication and its approved Azure-services
database firewall exception are not production security qualifications.

## Brand Commitments

Preserve the user-supplied App Service Builder symbol. The approved direction is a
modern engineering publication, not a product-launch page. The AKS Engineering Blog
is an information-design reference, not a source of reusable content or imagery.

## Evidence on Hand

The supplied logo and Builder documentation. Initial articles and illustrations
are original demo material, visibly identified as such. No real authors, release
announcements, testimonials, or production hostname have been supplied.

## Product Principles

- Reading and wayfinding lead; branding supports them.
- Content and assets stay in the repository.
- Pending links are honest, visible, and non-clickable.
- Demo material must never pass as a real product announcement.
# Roadmap and discovery

The publication includes a public-facing feature roadmap sourced from private
blog content, with one workflow board and independent availability labels.
Provisional items are visibly qualified and are not delivery commitments.
Readers can discuss each feature through a permanent public GitHub/Giscus thread.
Completed work has a full history; only ten recent matching completions appear
on the board. Header search includes published articles and roadmap items.
Homepage article counts are read-only, as are archive and roadmap discussion totals.

The separate Feature requests page reads public `enhancement` issues from
`microsoft/azure-app-service-builder`, with anonymous up/down voting directly on
the blog and GitHub links for discussion. PostgreSQL stores one active vote per
request/random browser identifier hash, separate from GitHub reactions. There is
no OAuth or identity guarantee; users can switch/remove votes, and clearing browser
storage can allow another vote. It is lightweight feedback, not a delivery roadmap.
Local development reads the public GitHub feed and uses an isolated local voting
API/database; hosted versions use the existing backend and database.
