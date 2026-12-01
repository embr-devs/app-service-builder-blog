# App Service Builder Blog

A Git-authored engineering publication built with Astro, TypeScript, and MDX.
All branding and original illustrations are stored locally. The site generates
static HTML, with a small Node API and external PostgreSQL for article view counts
and anonymous feature voting.
No external font service or full visitor-analytics suite is used.

Social sharing uses local 1200 x 630 PNG images.
`npm run build` generates these files in the static output and publishes their
absolute URLs, dimensions and descriptions in Open Graph and Twitter metadata.
Article pages keep their own cover; other pages use the supplied Builder logo
on a white background with padding, without cropping the mark.
The source SVG artwork and on-page images remain unchanged. Sharing services,
including Teams, may cache an older link card after deployment.

## Architecture

![Blog architecture: Builder deployment, managed-identity database access, GitHub integrations, and the active Front Door blog route.](docs/blog-architecture.svg)

[Open the full-size diagram](docs/blog-architecture.svg) or edit
[the Excalidraw source](docs/blog-architecture.excalidraw) using
<https://aka.ms/excalidraw>. Keep both files aligned when the architecture changes.

Solid flows show the underlying Builder deployment. Builder builds the static
site and Node API from `builder.yaml`; GitHub Actions validation is advisory,
not a deployment gate. Only the API connects to PostgreSQL, using the app's
system-assigned identity and a restricted database login. Giscus comments and
public GitHub feeds are separate integrations, not managed-identity flows.

The orange dashed section shows the **active public ingress** at
<https://builder.appservice.azure.com/blog/>. The November 3 cutover rebuilt the
blog with the public `SITE_URL` and `BLOG_BASE_PATH=/blog/`, after the Front Door
route was deployed. See
[Optional public base path](#optional-public-base-path) and
[Passwordless database access](#passwordless-database-access) for the settings
and operational details.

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

External article links open in a new tab, including Builder documentation
outside `/blog/` on the same hostname. Site navigation stays in the current tab.
External links elsewhere are marked explicitly with `target="_blank"`,
`rel="noopener noreferrer"`, and a screen-reader notice; future template and
release-note links should follow the same pattern. This works without JavaScript.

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

## Optional public base path

The production blog is hosted at <https://builder.appservice.azure.com/blog/>.
Its deployed settings are `SITE_URL=https://builder.appservice.azure.com` and
`BLOG_BASE_PATH=/blog/`. `BLOG_BASE_PATH` is an optional **build-time** setting,
defaulting to `/` for local/root builds. It controls generated URLs, not Front
Door configuration or redirects.

Try the prefixed local site with:

```bash
BLOG_BASE_PATH=/blog/ npm run dev
# Open http://localhost:4321/blog/
```

For an explicitly configured prefixed build:

```bash
SITE_URL=https://builder.appservice.azure.com BLOG_BASE_PATH=/blog/ npm run build
BLOG_BASE_PATH=/blog/ npm run verify:output
BLOG_BASE_PATH=/blog/ npm run preview
```

Keep the same base when building, verifying, packaging with `build:api`, and
previewing. `SITE_URL` must be an origin only, never include `/blog/`. Navigation,
assets, search, canonical/social URLs, and browser API requests use the base.
Article and roadmap discussion keys deliberately remain their original unprefixed
paths so existing threads and engagement counts are preserved.

Normal Markdown links/images and literal MDX `href`, `src`, and `poster`
attributes starting with `/` are prefixed automatically. For dynamic MDX
expressions, import `sitePath` from `src/lib/urls.ts` (using the appropriate
relative import) and call it on the unprefixed site path. External URLs,
protocol-relative URLs, relative paths, and fragments are left alone.

Builder's physical static output and `builder.yaml` routes stay at `/` and `/api`.
The separate portal Front Door configuration in `coreai/embr` proxies `/blog`
and `/blog/*` to that root layout using `originPath: "/"`, preserving query
strings and the public URL. `/blog/api/*` therefore reaches `/api/*`; the origin
Host/TLS name remains the service-issued Builder hostname, with health at
`/api/health`. This is not a DNS-path mapping or external redirect.

Source publication does not perform cutover. The agreed routing rollout sets
`frontDoor.blogRouteEnabled` to `"true"` in both Stage and Prod, enabling each
ring's blog route on its first Portal Front Door artifact deployment. No
preliminary disabled deployment is required. The flag remains available as a
per-ring rollback control; publishing or merging the routing PR does not deploy it.

The November 3 cutover is complete: the public homepage, all 18 HTML pages,
styles/images/scripts, search, canonical URLs, API health and reversible voting
were verified. Managed identity remains enabled without a database password, and
normal auto-deployment is restored. The original Builder hostname still serves
the backend but is not a supported browsing address: generated links require the
public proxy, and writes require the configured public Origin. It does not
automatically redirect. A full rollback to root hosting must coordinate the
root build/settings and the separate Front Door route. No database or discussion
migration is required.

Both rings use the same blog backend but have different browser-facing origins:
Stage is `https://builderapps.staging.azure.com`; Prod is
`https://builder.appservice.azure.com`. With Prod as `SITE_URL`, the current
strict Origin check rejects API writes from the Stage hostname. Fully
interactive Stage access requires a separately approved trusted-origin policy
in the blog API or navigation to the canonical production address. Enabling
the route in both rings does not itself solve that origin-policy decision.

## Feature requests

`/feature-requests.html` displays public issues labeled `enhancement` from
`microsoft/azure-app-service-builder`. Its existing Feature request form applies
that label automatically. Requests stay separate from the editorial roadmap;
votes never change delivery plans.

The board shows titles, short plain-text Customer problem excerpts, issue state,
triage/duplicate/not-planned labels, blog up/down vote buttons and GitHub comment counts.
Readers can filter open/all/closed requests and sort by newest or net support
(upvotes minus downvotes, then upvotes, then newest). Twenty requests appear per
page. Voting happens directly on the blog with no sign-in. Requests and
discussion remain on GitHub and require a GitHub account to contribute.

Blog votes are separate from GitHub reactions. A random UUID stored under
`builder-blog-voter` identifies the browser; the database stores only its SHA-256
hash, issue number and vote direction. One active vote per issue/browser is
enforced by the table's primary key. Click the same button to remove a vote or
the opposite button to switch. Writes are absolute/idempotent and transactional,
not increments. No raw IP, GitHub identity or geolocation is stored by voting.
Anonymous identifiers are not identities: clearing storage or using another
browser can allow another vote. This is lightweight feedback, not a ballot.

Votes survive navigation and backend restarts. A storage notification refreshes
other tabs; the **Refresh votes** button updates counts and reconciles uncertain
network results before further writes. UI counts change only after a confirmed
API response. If voting fails, request descriptions/discussion links remain
available, without showing fabricated zero votes. Browser storage is required to
vote. Closed, duplicate and not-planned requests cannot receive new votes, but an
existing vote can be removed.

The `/api/feature-votes` read endpoint and `/api/feature-votes/<issue-number>` POST
endpoint share the existing API's limits. POST requires the configured site
origin, JSON, a validated `X-Blog-Voter` UUID and a known feature issue from the
cached GitHub feed. Additional best-effort throttling limits each identifier to
30 write attempts/minute/process and bounds that limiter to 5,000 identifiers.
There is no authentication guarantee; determined users can replace identifiers.

In development, the browser reads the public GitHub API directly, with no token.
Hosted builds use the existing `/api/feature-requests` backend, which coalesces
requests and caches the feed for five minutes; upstream failures have a 30-second
retry cooldown. GitHub's anonymous rate limits still apply. No token or new
service is needed. Voting uses `blog_metrics.feature_votes` in the existing
PostgreSQL database. The fetch is bounded to ten 100-issue pages;
if more results exist, the board explicitly indicates the incomplete feed and
links to the full GitHub list. Bugs, feedback-only issues and pull requests are
not shown. Failed loads expose a retry and GitHub fallback, never a fabricated
empty list. GitHub remains the authoritative source.

The repository form warns that submissions are public. Do not include personal,
customer or confidential data in requests. Maintainers can relabel an issue to
remove it from the board; `duplicate` and `wontfix` are displayed explicitly.

### Run voting locally

Keep `npm run dev` running at `http://localhost:4321/`. In another terminal,
configure the `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` and `PGPASSWORD` settings
for an **isolated loopback PostgreSQL database**, apply `api/schema.sql` with its
administrator, and grant the runtime role access to the metrics/voting tables.
Run `npm run build` once to provide the local API's published-article manifest,
then `npm run dev:voting`. The API binds to `127.0.0.1:4324`; Astro proxies only
the voting endpoints to it. Local preview votes stay in that local database,
never in the hosted blog's database or in GitHub reactions.

Without a local voting API, the request feed still loads from GitHub, and the
page explains that voting is unavailable. `dev:voting` refuses non-loopback
database/site hosts; it is not a production entry point.

### Enable voting on an existing hosted database

Before deploying this revision, run `node api/migrate-votes.mjs` with administrator
`PG*` settings for the intended database. This idempotently applies the schema
and grants the existing `blog_counter` role SELECT/INSERT/UPDATE/DELETE on the
voting table. For a new database, `api/setup.mjs` includes these grants.
The runtime role must not have schema-creation privileges. The API checks voting
schema access at startup/health; missing migrations do not silently create a
table or fake working votes. No hosted database migration is performed by a
static build or packaging command.

## Release notes

Customer-facing updates live separately from blog articles at `/release-notes.html`.
The Resources menu links to this section; notes do not enter the article feed,
topics, article search, counters, comments, or published-article API manifest.

Add Markdown files under `src/content/release-notes/` using lowercase,
hyphen-separated filenames. Each entry generates `/release-notes/<filename>.html`.
Required frontmatter is `title`, `summary`, `periodStart`, `date` (the coverage
end date), and `availability` (`Private preview`, `Public preview`, or `GA`).
Dates must be quoted `YYYY-MM-DD` strings and the coverage end cannot precede
its start. Entries sort newest coverage end first. `draft` defaults to `true`;
draft notes have no public route and never appear in the index, including when
`BLOG_PREVIEW_DRAFTS` is enabled. Set `draft: false` in a reviewed publication PR
to include the note when that PR is approved and merged, not to schedule it.

Include only verified, customer-relevant changes deployed to the Production
service ring. Verify actual deployment and enabled configuration separately from
managed validation/bake completion; an in-progress release pipeline does not by
itself establish whether code is serving. Production is a service ring, not GA; state actual availability and
workload restrictions in each note. Do not infer new runtime support, automatic
updates to existing apps, or required customer actions from image maintenance.
Keep private source links, consumed artifact/build identifiers, baseline SHAs,
and deployment evidence in the PR body only, never in content or frontmatter:
generated public files are not private even if this repository is private.
Use a PR for team approval; do not directly deploy or publish notes.

## Write a post

Give each article a folder under `src/content/posts/YYYY/MM/<slug>/`, using its
publication year/month and a globally unique lowercase-hyphenated slug:

```text
src/content/posts/2026/11/introducing-app-service-builder/
  index.md
  media/
    cover.svg
    deployment-progress.png
```

Use exactly one `index.md` or `index.mdx` per post. The folder's year/month must
match the frontmatter date in UTC. The public route stays `/posts/<slug>.html`;
dates and `/index` never enter reader URLs, search, discussion keys, or API
identities. Moving a post to another month does not change its URL. Reusing a slug
anywhere in the collection, including drafts, fails validation.

```yaml
---
title: "Your article title"
summary: "A useful, short description of what the reader will learn."
date: 2026-11-17
author: jordan-selig
tags: [engineering, tutorials]
featured: false
draft: true
demo: false
image:
  src: ./media/cover.svg
  alt: "Source code flows through a build step into a running application."
---
```

This frontmatter illustrates a new article's draft metadata. For another post,
add or reuse its approved author in `src/data/authors.ts`, confirm the publication
date, and keep `demo: false` for real writing. Set `draft: false` only after
editorial and publication approval; a future date does not schedule publication.

- A draft has **no public article route** and is excluded from homepage, archive,
  topics, and search. Output verification checks every draft's exclusion.
- At most one published post may have `featured: true`. Without a featured post,
  the homepage uses the newest published article.
- Topics are defined in `src/data/topics.ts`. Unknown authors, unknown/duplicate
  tags, invalid dates, and malformed route slugs fail validation.
- `image` is optional. Its `src` must be a colocated `./media/<cover-name>.svg`
  or an editorially approved `.jpg` (for example, the original episode thumbnail
  for a podcast post). Use optional `image.caption` to credit non-illustration
  artwork; do not describe a thumbnail as an original concept illustration.
  with a lowercase-hyphenated name; `alt` must be meaningful, nonempty text.
  Astro validates and emits the asset. Cards, the featured story, article, and
  social metadata use the same cover, without a shared image-ID registry.
  `npm run build` generates 1200 x 630 PNG sharing previews from the emitted
  cover URL, including approved JPEG thumbnails. Development previews omit that image metadata because the PNG
  derivatives exist only after a production build.
- Keep post-specific screenshots and diagrams in that post's `media/` folder.
  Markdown image syntax such as `![Deployment progress](./media/deployment-progress.png)`
  works in both Markdown and MDX. For JSX, import the image and use Astro's
  `Image` component; a literal `<img src="./media/...">` is a browser-relative URL,
  not an asset import. Astro emits local images under `_astro/` and supplies the
  configured `BLOG_BASE_PATH`; do not prefix generated asset URLs again.
- Shared branding and author photos remain in `public/assets/brand/` and
  `public/assets/authors/`. Treat media as publishable: draft visibility is not an
  access-control mechanism for assets imported during a build.
- Markdown headings generate article navigation. Fenced code blocks are
  syntax-highlighted and get accessible copy controls when JavaScript and secure
  clipboard access are available.
- MDX supports richer article markup, including semantic callouts.

For an embedded video, use a `.video-embed` wrapper around a titled iframe with
explicit dimensions; the article styles preserve a responsive 16:9 player.
Use the privacy-enhanced `https://www.youtube-nocookie.com/embed/<video-id>` URL,
no autoplay, and a visible watch-on-YouTube fallback link outside the iframe.
External video frames are an intentional exception to local article assets;
privacy-enhanced mode does not make playback local or eliminate YouTube's data
processing. The current hosting response has no CSP restricting frames. If a CSP
is added, allow `https://www.youtube-nocookie.com` in `frame-src`, not a wildcard.

The short podcast post, `get-started-with-builder-podcast`, is dated **November 28,
2026**. Following author approval, it uses `draft: false` for publication and
does not replace the featured announcement. Its hero is the original episode
thumbnail selected by the author, stored locally with a source caption.

The seeded demo articles and demo author have been removed. The first real post,
`src/content/posts/2026/11/introducing-app-service-builder/index.md`, is credited to
Jordan Selig with a planned launch date of **November 17, 2026**. Its publication
PR sets `draft: false` and preserves `featured: true`, making it the homepage's
featured article and including it in the archive, topics, search, and published
article API manifest on the next build and deployment after merge. The date does
not delay publication: hold the PR until the intended release.

The early-user section includes the author-supplied testimonials attributed to
Peter Paul Kirschner, Software Architect & Founder @ KYANIS, and
Stacy Cashmore, Omniplan Development B.V., without quote
placeholders. The repository-only editorial checklist below
still requires launch-claim approvals, documentation
readiness, and walkthrough review. Do not merge the publication PR until those
items are resolved. Neither a passing build nor this visibility change verifies
public-preview availability. The currently deployed site stays unchanged until
the publication change is merged, built, and deployed.

#### Launch editorial checklist before merging the publication PR

Hold the publication PR until launch approval and the remaining editorial items are
resolved. Keep this checklist here, not in article HTML comments, which are
included in the generated public page.

- November 17, 2026 is the author-confirmed planned launch date, not an automatic publication schedule.
- Confirm public-preview launch readiness, supported runtimes, and resource limits. Existing published release notes and roadmap still describe private preview.
- Author confirmed launch availability in West US 2, open to all Azure subscriptions, and the documentation/regions destinations. Ensure the separate documentation PR has landed before publication.
- Verify the sandbox architecture, isolation, and cross-product infrastructure claims with approved primary sources.
- Confirm launch support for the Builder CLI and app canvas in each named coding client.
- Approve the free-preview duration and pricing/billing language; it is not verified by the article import.
- Refresh the captured preview walkthrough against the launch UI.
- The portal URL and feedback through its navigation bar are confirmed. Verify any direct quickstart/limits links before adding them.

Reviewed roadmap entries and release notes remain available independently.
Legacy illustrations stay available as reusable concept artwork. Demo labeling
and noindex support remain for explicitly synthetic content, but output
verification rejects demo articles in a publication build.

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
  original evidence-based content, coordinated cover generation, draft preview,
  and local checks.
- [generate-builder-cover](.github/skills/generate-builder-cover/SKILL.md): original
  SVG cover creation and revision using the shared palette, style, sizing,
  crop, and accessibility rules in [DESIGN.md](DESIGN.md).
- [review-builder-article](.github/skills/review-builder-article/SKILL.md): editorial
  gates for value, truth, reproducibility, identity, links, privacy, accessibility,
  and publication readiness, with explicit evidence and actionable findings.

Ask Copilot, for example: "Use write-builder-article to draft a tutorial about
[your topic]" or "Use review-builder-article to review [your post path]."
The skills are also readable guides for human contributors.

New article drafts include cover generation by default unless the author asks
for no cover or reuse. Authors can describe a subject or request revisions such
as "show source flowing into a running app, in sage"; the publication's visual
standards remain fixed. Covers are drawn directly as local SVGs by the
authoring assistant, not generated by a configured image-model API.
No cloud service, API key, or paid image-generation setup is required.
The skill guides creation and validation; it is not a build-time image generator
and CI does not judge artistic consistency.

New work stays `draft: true` until explicitly approved. A passing review means
ready for editorial approval, not permission to publish, push, or deploy.

## Article view counts

Published articles display PostgreSQL-backed approximate view counts. The static
site calls the same-origin Builder API at `/api/views/<slug>`. The backend accepts
only slugs from its build-generated published-route manifest. Drafts omit the
counter; localhost and builds without `SITE_URL` never automatically record views.
The homepage featured story, every smaller homepage card, and the all-articles
page display totals using read-only GET
requests. Browsing, searching, or filtering that list does not record views.
It also shows top-level comment counts (excluding replies) and all reactions on
each article's Giscus/GitHub discussion (excluding reactions on comments).
These link to the article's comments section. `/api/engagement/<slug>` reads
the existing public Giscus API without tokens or reader sign-in; it never creates
threads, comments, or reactions. Counts are cached for two minutes per API
replica, with concurrent requests coalesced and failed reads held for 30 seconds
before retry. A confirmed missing thread shows zero; service failures show
unavailable, not zero. The Giscus endpoint is an upstream implementation API,
not a versioned contract, so shape changes may temporarily make counts unavailable.
The shared public comments configuration is staged separately into the backend.
Counters load only on page open/reload; an already open page does not poll or
refresh when the cache expires. Two minutes is a cache lifetime, not a push-update
guarantee.

The API is live on the [Builder blog](https://app-service-builder-blog-69b004c7.app.westus2.builderapps.dev/).
It runs alongside the static site in the same Builder app and connects to the
existing PostgreSQL server below. Counts and session deduplication persist across
redeployments; no separate analytics service or reader sign-in is required.

A view means **one article visit per browser session per UTC day**, not a unique
person. A random session identifier lives in `sessionStorage`, not a cookie; it
is hashed before database storage. Raw IPs, browser fingerprints, and geolocation
are not collected by this feature. Blocked browser storage falls back to a
read-only count. The API atomically records a receipt, total, and daily total.
Repeated POSTs are idempotent for that article/session/day, including after
restart. Receipts older than two days are deleted in bounded hourly batches.
Totals and daily aggregates remain. Clearing storage, new sessions, and malicious
clients can increase counts; this is not audited traffic or a full analytics suite.

`GET /api/views/<slug>` reads a total; `POST` sends `{ "session": "<UUID-v4>" }`
with JSON and the configured site Origin. No browser/database credentials are
needed for the public API. `/api/health` checks database reachability. Requests
have bounded body sizes/timeouts/concurrency and a 120-request/minute limit per
API replica, not a distributed per-visitor firewall. Errors show **Views
unavailable**, never a fabricated zero, and don't block reading or comments.

The API reads `PGHOST`, `PGDATABASE`, `PGUSER`, `PG_AUTH_MODE`, and `SITE_URL`
from its runtime environment. On the deployed app, the three `PG*` connection
settings come from the Builder named connection `postgres` (see
[Passwordless database access](#passwordless-database-access)); `PG_AUTH_MODE`,
`SITE_URL`, and `BLOG_BASE_PATH` remain manual Builder variables. `PG_AUTH_MODE` explicitly selects `password` (the backward-compatible
default) or `managed-identity`. Password mode also requires `PGPASSWORD`.
Managed-identity mode uses the app's **system-assigned identity**, not a
developer login, client secret, or `AZURE_CLIENT_ID` selection. It never falls
back to the stored password if identity authentication fails.

All Builder components receive configured variables during builds and runtime:
there is no runtime-only secret toggle. Never read database settings from
Astro/client code, log environment values, commit credentials, or embed them in
output. Remote database connections verify TLS certificates. The identity SDK
and database adapter are server-only dependencies; builds do not need a database
token and never request one.

### Passwordless database access

The existing production-region Builder app can use its system-assigned identity
for PostgreSQL. This is separate from visitor sign-in and from the optional
public `/blog/` route. Key Vault is not needed to hold a database password when
the API uses direct Entra authentication.

The deployed blog now uses `PG_AUTH_MODE=managed-identity` with the restricted
`blog_counter_mi` login. `PGPASSWORD` is absent from both its desired variables
and active runtime configuration. PostgreSQL password authentication and the
existing password login remain available for other authorized access; the API
does not use them.

Since November 17, 2026, the database settings use Builder's **Connections**
feature instead of manual variables. The named connection `postgres` targets the
`asb-blog-pg-3e993fae` Flexible Server resource, selects the app's
`SystemAssigned` identity, and maps host, database `blog`, and user
`blog_counter_mi` to `PGHOST`, `PGDATABASE`, and `PGUSER`. Builder delivers
these runtime-only, so the API code is unchanged, and the dependency appears in
Builder's architecture view. The connection records configuration only: it does
not create database roles, grant privileges, open the firewall, or test access.
Manual variables with the same names are rejected, so don't re-add them. The
installed Builder CLI has no `connections` command yet; edit the connection in
the Builder Portal or through the documented ETag-guarded ARM
`properties.versionConfiguration.connections` list, then deploy a new version.
Reactivating a version from before the migration restores the manual variables.

Enable the app identity and complete its deployment, enable Entra authentication
on the existing PostgreSQL server, configure a human/group Entra administrator,
and map the **app principal object ID** to a non-administrator PostgreSQL role.
The runtime login inherits only the existing `blog_counter` role's database
privileges and has its own connection limit of 12. An Azure IAM role alone does
not grant SQL table access. No database or schema replacement is required.

For rollout, keep PostgreSQL password authentication available, first deploy this
code in password mode, then set `PG_AUTH_MODE=managed-identity` and `PGUSER` to the
mapped login and deploy again. Keep `PGHOST`, `PGDATABASE`, and the current
origin unchanged. Verify database health, counters, voting, least privilege and
new physical connections before removing `PGPASSWORD` from Builder variables.
The adapter requests `https://ossrdbms-aad.database.windows.net/.default` through
`ManagedIdentityCredential`; `pg` calls its async password provider for each new
physical connection. The SDK refreshes expired cached tokens. Expired, missing,
or failed token acquisition is an error, never a password fallback.

Keep local isolated PostgreSQL tests in password mode. The managed-identity
tests use fake credentials and the actual SDK against a loopback identity
endpoint, including simulated token expiry; they do not contact Azure. The API
package pins a supported SDK release and a narrow MSAL `uuid` override to avoid
known dependency advisories; its SDK token-acquisition/refresh test covers that
combination.

During transition, an explicit rollback sets `PG_AUTH_MODE=password`, changes the
connection's user mapping to `blog_counter`, and supplies a valid `PGPASSWORD` through authorized Builder
configuration, then deploys a new version. After password cleanup, changing the
mode alone is not a rollback: a valid credential must deliberately be restored.
Retained versions have frozen configuration and may still contain previous
secret settings; review a version before selecting it for rollback.

App deletion/recreation produces a new system-assigned principal, so its
database mapping must be recreated deliberately. Identity does not bypass the
database firewall or provide private networking. The app does not use Key Vault:
managed identity leaves no database secret to store.

The PostgreSQL schema is `api/schema.sql`. Deployment setup uses a separate
administrator; runtime role `blog_counter` can update counters and prune receipts
but cannot create tables or administer the database. Schema changes must be
applied separately and remain compatible with retained Builder versions. The
runtime image deliberately excludes administrative setup/migration files.

The existing server is `asb-blog-pg-3e993fae` in westus2, under
`rg-azure-app-service-builder-blog`: PostgreSQL 16, Standard_B1ms, 32 GiB, and
7-day backups, in subscription `3e993fae-f7aa-4df2-8712-5fd25b5ea26c`.
The original staging bootstrap script, `infra/provision-postgres.py`, targets
this exact server for provisioning,
sets up the restricted role, stores credentials without printing them, and
removes its temporary single-IP setup rule. It refuses to replace an existing
server; do not rerun it to reset a working database. The generated admin password
is not retained: reset it through Azure for future administrative work.
If first-time provisioning was interrupted before database variables were saved,
`--resume-unconfigured` verifies the exact tagged server, waits for readiness,
and rotates its unused administrator password to finish setup. It refuses this
recovery once any `PG*` Builder variables exist; do not use it on an active setup.
It retains its historical staging control-plane target and is not a migration
or production-environment provisioning tool. The October 28 Builder replacement
reused this database and its credentials without running that script.

The **Azure-services firewall exception was explicitly approved during staging**
and remains unchanged as the `StagingAzureServices` rule:
Azure workloads in other subscriptions can attempt connections. It is not
restricted to this Builder app, although TLS/password/database privileges still
apply. There is no all-internet firewall rule. Replace the broad Azure exception
with qualified narrow egress/private networking before a production workload; Builder's
current preview does not expose those customer networking controls. Deleting
the Builder app will not delete PostgreSQL or its data.

Local API validation requires an **isolated loopback PostgreSQL database named
`blog_api_test`** and an administrative test role:

```bash
npm ci --prefix api
PGHOST=127.0.0.1 PGPORT=5432 PGDATABASE=blog_api_test PGUSER=your_test_admin \
  npm test --prefix api
```

Supply a local test password through the environment if required. Never point
integration tests at a real blog database: tests truncate counter tables and
create/remove a temporary restricted role. CI uses a PostgreSQL 16 service.
For compute packaging, use a separate fresh output directory:

```bash
DESTINATION_DIR=/absolute/path/to/fresh-api-output npm run build:api
```

This generates `api/` with runtime dependencies and the public-route allowlist.
An empty article allowlist is valid for a release-note or roadmap-only site:
the API can start and serve health, feature requests, voting, and roadmap
engagement while article view and engagement endpoints return 404.
Compute startup is `node api/server.mjs` from the generated output root;
Builder web components must not declare a scalar `output` field.
The existing `build:builder` stages static content only. Both are declared in
`builder.yaml`, with the API mounted at `/api` and static assets at `/`.

## Article comments

Published articles use [Giscus](https://giscus.app), backed by public GitHub
Discussions in [embr-devs/app-service-builder-blog-comments](https://github.com/embr-devs/app-service-builder-blog-comments).
The blog's source repository stays private. Comments require no additional
database, backend, or browser API secret.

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

## Roadmap and site search

`/roadmap.html` shows one workflow board: Backlog, In progress, and Done.
Work that has not started belongs in Backlog. Board cards are compact and show only
the short title plus an ETA, or the completion date for Done. The Done column shows
the six most recent completions, then links to the full completed-work history.
Availability is independent of work status: Not yet available, Private preview,
Public preview, and GA appear with explicit text in the feature detail panel and the
completed-work history, alongside the summary, description, ETA, and discussion counts.
Board search matches titles and summaries; the completed-work history can also filter by availability.
Readers open features in panels, with direct links such as
`/roadmap.html?item=custom-domains#feature-custom-domains`. There are no separate
feature pages. Each feature uses the same public Giscus repository/category,
with its own strict `/roadmap/<id>.html` discussion key (an identifier, not a page).
Renaming
the title or moving a status preserves the discussion; changing the ID does not.
On the board and completed history, feature and discussion links open a right-hand
detail panel without losing scroll position or filters. Mobile uses a full-screen
panel. The whole card is clickable through its feature link, including keyboard
and modified-click navigation; on completed-history rows, comment and reaction links remain separate targets.
Escape or Close restores focus; browser Back closes the panel and Forward
reopens it. Modified clicks open the selected panel in a new tab. Without
JavaScript, the same board includes feature details and GitHub discussion links.
Comments load only for the selected feature and are cleaned up on close.
Roadmap discussion counts use read-only `/api/roadmap-engagement/<id>` requests
with a separate build-generated allowlist, the same two-minute cache policy, and
the existing two-worker client queue. Roadmap browsing does not record views.

Edit `src/content/roadmap.json` in the private blog source repository. Each item
has an immutable safe `id`, a permanent unique positive integer `number`, title,
summary, description, `workflow`, `availability`,
and public-safe `rationale`. Optional fields are `draft` (excluded from every public
route, search index, and API manifest), `provisional` (defaults to true),
`completedDate` (YYYY-MM-DD), `publicLink` (HTTPS), and `relatedItem` (another
public roadmap ID). Related scopes link to one another without combining their
discussion keys or feedback. Self-links, missing targets, and draft-only targets
fail content loading. Confirm descriptions and
availability before marking an item nonprovisional. Never put private source links,
customer details, or secrets in this file. Use the reviewed export workflow below
for status and availability alignment; continue editing customer wording here.
The October 31, 2026 refresh preserves
the original 27 IDs and numbers and adds eight reviewed items numbered 28-35.
The November 1, 2026 planning update preserves all 35 existing records and adds
six confirmed planning items numbered 36-41. The subsequent Azure CLI split
preserves all existing IDs and numbers and adds native commands as item #42.
The November 2, 2026 update adds Static Web Apps migration tooling and hosted
functions as items #43 and #44 without changing existing records.
The environment clarification reuses ephemeral previews as item #25 and adds
persistent-environment grouping as item #45.
The November 4, 2026 refresh clarifies existing capabilities without changing
their states or completion dates, and adds outbound VNet integration and private
inbound endpoints as items #46 and #47.
The November 5, 2026 update adds a dedicated Next.js App Router standalone
qualification item #48 without changing existing records.
The November 10, 2026 reviewed status alignment preserves all 48 existing IDs and
adds six approved customer-facing scopes numbered 49-54. The November 11, 2026
review adds stack management, zone redundancy, multi-region resilience, and a
documentation MCP server as items 55-58 without changing existing records.
The November 16, 2026 current-state review adds six customer-facing scopes
numbered 59-64 and retains the existing preview availability unchanged.
The subsequent November 16 correction records managed connectors (#52) as Done
with current Private preview access, staged for Public preview in the launch PR.
It also adds RayFin integration (#65) as In progress / Not yet available.
GitHub Enterprise Cloud repository support on `*.ghe.com` (#66,
`github-enterprise-cloud`) is Backlog / Not yet available. This is separate from
existing `github.com` support and does not promise GitHub Enterprise Server
support, automatic enterprise access, or a delivery date. Its public request is
[microsoft/azure-app-service-builder#29](https://github.com/microsoft/azure-app-service-builder/issues/29).
HTTP request logs (#67, `http-request-logs`) are In progress / Not yet available,
with a Q4 2026 calendar-year ETA. The Portal experience is under development,
separate from runtime logs and HTTP metrics. HTTP metrics work is in progress
while runtime metrics remain Backlog; the combined metrics card remains Backlog.
Customer outbound VNet integration is In progress, not confirmed implemented or available.
Stack management is In progress for discovery, not delivery, with its Q1 2027 ETA
unchanged. The create-and-connect external-service experience is In progress and
under development, remains unavailable, and has no ETA; its scope includes the
app-create flow, provisioning a new service or selecting an existing one.
Portal connector setup (#68, `portal-connector-setup`) is Backlog for discovery /
Not yet available with no ETA: choosing and configuring a supported Azure connector
directly in the Builder portal, without promising automatic consent, a provider
catalog, or broad SaaS coverage.
There are 68 retained identities; withdrawn items #53, #62, and #64 are nonpublic and
their numbers and discussion identities remain reserved, never deleted or reused.
They are marked `draft: true`, excluded from rendering, search, API membership,
and the reviewed export. Strict imports reject attempts to restore those
nonpublic keys. Dedicated Builder-app stable outbound IP work (#64) is not planned;
its retained record is historical, not a current completion or availability claim.
All 65 public items are nonprovisional:
twenty-three Done, twenty-one In progress, and twenty-one Backlog.
Twenty-five are in Public preview; one is in Private preview; thirty-nine remain Not yet
available. The November 17 owner confirmation also records stopped-app page
customization (#61) as Done / Public preview without inventing a completion date.
The matching reviewed export carries the same current availability. Public preview is for
development and test workloads, not production
workloads or general availability. Availability does not imply completion.
The content file is authoritative for each item's state and review date;
unchanged items retain their earlier confirmations.
The November 9 alignment marked all then-existing Private preview capabilities
Done. The November 10 correction supersedes that interpretation for ARM resource
management and scale-to-zero: ARM is In progress / Not yet available for the
broader supported management experience. That review recorded scale-to-zero as
Backlog / Private preview; the launch changed its availability to Public
preview. The November 17 owner confirmation restores scale-to-zero to Done
without changing its Public preview availability or bounded capability scope.
Both records retain their historical November 9 completion-confirmation dates,
which are not original release dates. Scale-to-zero now appears in completed
history; ARM does not while its current workflow remains In progress.
Existing bounded ARM/Bicep evidence and public guide links are retained; they do
not establish availability of the broader management experience.
The dedicated CLI, Copilot app canvas, and recovery retain their bounded
Done workflow states, with availability staged for Public preview at launch.
No GA availability, expanded capability scope, or future delivery date is added.
New unreviewed items should remain provisional; their conservative availability
placeholders are not verified access information or delivery commitments.

### Reviewed roadmap linkage

The public blog keeps its own customer-facing summaries, descriptions,
public guide links, permanent IDs/numbers, provisional flags, votes, and discussion
keys. Short public titles, workflow, availability, and optional estimated calendar
quarters are aligned from a manually reviewed, sanitized JSON export. There is no private repository connection in the site
runtime, build, or public CI, and no automatic publication.

The version 1 contract is exactly:

```json
{
  "schemaVersion": 1,
  "items": [
    {
      "stableId": "static-site-deployment",
      "workflow": "Done",
      "availability": "PrivatePreview"
    }
  ]
}
```

The example shows one entry; a real export must include every current public
roadmap ID exactly once (currently 65). `workflow` accepts `Backlog`,
`InProgress`, or `Done`; `availability` accepts `NotYetAvailable`,
`PrivatePreview`, `PublicPreview`, or `GA`. The importer maps these to the existing
display labels. Supporting future availability enums does not move any item to
that stage. Unknown fields at either level, invalid enums, duplicate IDs, missing
IDs, unknown IDs, and draft-only IDs fail closed. Internal-only items, issue links,
engineering notes, and owners must never enter the export. Version 2 additionally
allows only optional `estimatedQuarter`, such as `"2027-Q1"`, on each item.
These are calendar-year estimates from reviewed canonical Target quarter values,
not fiscal quarters, availability stages, or delivery commitments. Omit TBD.
An omitted estimate in version 2 clears an earlier estimate; legacy version 1
is rejected when local estimates exist, so stale transfers cannot erase them.
Version 3, the current snapshot format, additionally requires `title` on every
item: the reviewed short public card title (trimmed, single line, at most 80
characters), for example
`{"stableId":"static-site-deployment","title":"Static websites","workflow":"Done","availability":"PublicPreview"}`.
Imports require version 3 so a regenerated snapshot always keeps the reviewed
titles; versions 1 and 2 remain accepted only for read-only status checks.
Cards and details label noncompleted estimates as **ETA**. A page-level disclosure
explains that calendar-quarter ETAs are subject to change and are not commitments;
availability is separate. Done cards hide estimates and retain their actual completion history.
Additions/removals require a separate editorial and membership review, not an
import. This is a status-alignment tool, not a way to copy internal roadmap prose.

After obtaining an explicitly reviewed sanitized file outside the repository:

```bash
# Read-only: reports each workflow/availability difference and exits nonzero on drift.
npm run roadmap:check -- /path/to/reviewed-export.json

# Explicit local update only; use the actual review date, never a delivery estimate.
npm run roadmap:import -- /path/to/reviewed-export.json --review-date YYYY-MM-DD

# Compare content with the checked-in reviewed snapshot, also run in CI.
npm run roadmap:check
```

Import updates only titles, workflow/availability, estimates, and public-safe status-review provenance for
changed items (a title-only change adds no status provenance), then saves the sanitized snapshot to
`docs/roadmap-reviewed-export.json`. Inspect both diffs and separately review
whether existing customer wording still describes the bounded capability
accurately. Summaries, descriptions, and public links are never imported or promoted automatically.
Prior rationale is retained as explicitly superseded historical context.
Existing completion dates are preserved; a newly Done item without a known date
remains undated. The review date is recorded only as review provenance, never
assigned as a completion or release date. A future review date is rejected. An unchanged item is not rewritten or
given a new date. Private preview remains development/test access, not production
support, a new release, or a GA promise.

The consistency check only knows the reviewed file it receives (or the committed
snapshot by default). It cannot discover later internal changes without another
reviewed export. Commit the reviewed content and snapshot together through the
normal review process; importing does not commit, push, deploy, or publish them.

### Public capability scope

The refreshed scope is aligned with the public
[feature-status page](https://builder.appservice.azure.com/docs/resources/feature-status/)
and its linked guides. GitHub and Microsoft Entra visitor sign-in and managed
identity record the initial supported implementation as Done / Private preview,
not qualification of every provider, tenant, or destination-service combination.
Identity can be configured during creation or on the Identity page, including
creating a user-assigned identity in the Portal. Save and deploy applies it to the
running app after successful deployment. Identity-only changes can redeploy
retained output without a source rebuild; changing app variables requires a new
build. Destination permissions and network access remain customer-owned, and
documented identity support does not qualify every runtime credential path.
Runtime log export supports user-assigned-only identity when `identityResourceId`
selects an attached identity; without that selector it requires system-assigned
identity. Export remains environment-enabled and ARM-only, with a customer-owned
workspace, custom table, DCE/DCR, ingestion role, and network access. Verify newly
arrived records: this contract refresh is not a new end-to-end export test.
Runtime-log inspection (#15, `runtime-logs`) is Done / Public preview for the
accepted replica-aware baseline: bounded CLI snapshots, following a selected
replica, and Portal streaming up to five instances. Snapshots can select one or all
replicas; follow supports one replica, not all replicas or JSON, for up to ten
minutes and may end sooner. Following or reconnecting may miss or repeat
lines; this is not a lossless, complete log history. Distinct stdout/stderr
attribution, complete process-output capture, and qualification of a particular
deployed build are not established by that acceptance; further qualification
remains open. Log Analytics export remains separate. No completion date was
supplied, and the review date is not used as a completion or release date.

Creation's Access step offers identity and visitor-authentication setup before
first deployment, including an opt-in tenant sign-in preset. Both choices can be
skipped and configured later; required sign-in is not asserted as the default for
every new app. The Authentication page combines provider setup, access rules,
Save, and Test sign-in. GitHub source authorization remains separate from visitor
authentication. Source selection can restore a saved connection across reloads,
offers Change account, waits for the full repository inventory, and preserves
source/template choices across creation-region changes.

ARM JSON and Bicep-emitted JSON can provision and update app resource settings,
separately from source authorization, builds, and runtime deployment. Bicep
`BCP081` can mean missing resource property types; emitted JSON is not a
strong-typing guarantee. What-if predictions can include computed/omitted-field
noise, so review intended writable settings and subsequent readback.
ZIP source deployment does not complete first-class GitHub Actions integration,
and inline Portal template forks do not complete no-YAML onboarding. Guided setup
(#7) remains In progress, with Public preview availability confirmed on November 17
for detected-layout configuration generation and persistence in supported GitHub
repositories without `builder.yaml`, with Settings review. Explicit manifests
remain authoritative and ambiguous repository shapes fail. Review and commit of
exact generated content, including repository-ownership, source-revision, and
existing-file guards, and end-to-end shared-preview qualification remain unfinished.
This is not universal no-configuration or Next.js support, a fresh hosted
qualification result, or a completion/release date. Positive-minimum
HTTP autoscaling is separate from explicit image-backed scale-to-zero, whose idle
window is provider-owned and whose sleeping can interrupt active work.

Azure Policy integration and its built-in catalog sub-scope share planning and
are both In progress / Not yet available. The integration keeps roadmap #36
(`azure-policy-support`); the catalog keeps #41 (`azure-policy-built-ins`).
Reciprocal related-scope links explain the relationship without duplicating an
independent integration or retiring the broader customer capability. Both retain
their original discussion/engagement keys; feedback is not deleted or combined.
The generic built-in Require a tag on resources policy can deny resource writes
with missing tags; this limited enforcement is documented and observed.
Broader service-specific policy coverage remains under qualification, not broad compliance assurance
or a shipped Builder-specific policy pack. The built-in Azure Policy
inventory/catalog remains unavailable; definitions, scenarios, effects,
aliases, assignability, and documentation still need delivery and qualification.
Microsoft Defender for Cloud, Application Insights integration, and native
persistent application storage are also Backlog / Not yet available;
work has not started and their supported scope and design remain to be defined.
Existing ARM access controls, runtime log export, app-owned external stores,
replica snapshots, and blob-backed static hosting do not deliver those features.
Billing is In progress / Not yet available because a billing-model study is
underway, not because charging has started. Billing model, meters, pricing,
and transition remain undecided; the existing preview offer is unchanged.
These governance, diagnostics, storage, and billing scopes have no completion dates, public ETAs, pricing commitments,
or promised future free or paid terms.

The six November 10 additions are regional expansion (#49,
`next-production-region-batch`), sovereign-cloud support (#50,
`sovereign-cloud-support`), air-gapped-cloud support (#51,
`air-gapped-cloud-support`), first-class Azure managed connectors (#52,
`managed-connector-integration`), a public-preview portal experience (#53,
`public-preview-portal-ux`), and a Visual Studio Code extension (#54,
`vscode-extension`). Item #53 was subsequently withdrawn from public membership;
its retained record is historical, not a current public planning commitment.
Regional expansion and the VS Code extension are In progress;
sovereign and air-gapped work remain Backlog. Managed
connectors were subsequently confirmed Done with Private preview access and are
staged for Public preview with the announcement. The other four public scopes remain Not yet
available. Names, operations,
clouds, regions, distribution, and supported coverage remain subject to
qualification; no region list, connector catalog, extension listing, event launch,
or delivery date is promised. Withdrawing item #53 does not change the
current portal's separately tracked availability. First-class managed connectors are
actual supported Connector Namespace integrations through Builder Connections,
distinct from named nonsecret service-connection settings. Namespace and connection
setup, identity policies, and owner consent remain separate prerequisites; no
turnkey provisioning, universal connector catalog, or released CLI command set is
promised. No completion date was supplied for the connector correction.
Internal-only work is
not part of public membership or the sanitized snapshot.

The November 11 additions are stack management (#55, `stack-management`),
zone redundancy (#56, `zone-redundancy`), multi-region resilience (#57,
`multi-region-resilience`), and the Builder documentation MCP server (#58,
`builder-docs-mcp`). The first three are Backlog; the documentation MCP pilot is
In progress. All four are Not yet available. Stack definitions, operations,
resilience architecture, regional coverage, and recovery behavior remain
unqualified; no SLA, failover, replication, or delivery guarantee is added.
Multi-region resilience is distinct from regional service expansion.
The MCP scope is intended anonymous, read-only search and reading of already-public
Builder docs for coding agents through the Model Context Protocol: a standalone
development/test pilot, not Builder-managed MCP hosting, app administration, or
private documentation access. It does not announce an endpoint, supported routing,
official availability, or a launch date. Internal automation remains excluded from
public roadmap membership and the reviewed export.

The November 16 additions cover creating and connecting an external service (#59),
custom error pages (#60), custom stopped-app pages (#61), and selected UI
accessibility remediation (#63). The November 17 confirmation records bounded
visitor-facing stopped-app customization as Done / Public preview; its completion
date is unknown and omitted. This is separate from other error-page coverage and
does not imply automatic wake or changed stop/start or scale-to-zero behavior.
The other three scopes remain Backlog / Not yet available.
The create-and-connect experience is distinct from existing-resource connection
settings and managed connectors; the service catalog and lifecycle are undecided.
Visitor-facing error and stopped-app pages are separate scopes without runtime
fixes, automatic resume, or changed scaling semantics.
Selected accessibility remediation is not all-product conformance
or certification. No delivery dates or new availability are promised.

RayFin integration (#65, `rayfin-integration`) is In progress / Not yet available.
The supported Builder-hosted app workflow and app-host/authentication contract
remain to be agreed. Server-side integration requires an explicitly supported
audience and authorization contract; no completion date, delivery commitment, or
automatic access is promised. Static Web Apps migration remains its existing
unavailable roadmap scope, not additional public cards for implementation tasks.

Azure Activity Log already records sampled resource create, update, delete, and
policy-denial events. Verify the events needed for an audit control and allow
for delayed arrival. Management events do not prove a healthy serving deployment
or a complete source-build/activation/request history. The broader Activity Logs
card remains Backlog / Not yet available for comprehensive audit/lifecycle coverage.

Service connections (#22) remain In progress, with the mostly delivered core
named-connection configuration baseline available in Public preview. Hosted
managed-identity operations are qualified for Azure Blob Storage, Foundry inference,
and PostgreSQL with system-assigned and user-assigned identities, plus bounded
named-connection Application Insights ingestion. Eleven enabled profiles are
configurations, not qualification of all service operations. More services and
proper Preview-environment support remain unfinished, as do retained-version,
lifecycle, authorization, diagnostics, protected-credential, and released CLI
qualification. A Production-environment check does not qualify production workloads,
every operation, or an SLA. Destination resources, identities, network reachability,
permissions, database principals, and SDK credentials require explicit setup;
Connections does not automatically provision services or grant universal access.
Commands require a CLI release containing them, not assumed package qualification.
Settings are runtime-only; static browser frontends do not receive server-side
values. No completion/release date or new independent hosted test is asserted.

The initial Azure CLI extension retains item #32 (`azure-cli-integration`);
later native built-in Azure CLI commands have item #42
(`azure-cli-native-commands`). The extension is In progress; native commands remain Backlog.
Both are Not yet available, without
completion dates or public ETAs. Extension delivery does not complete the native
commands, and neither item changes the dedicated Builder CLI or PowerShell scope.
Azure PowerShell integration is also In progress / Not yet available. The reviewed
public workflow vocabulary deliberately maps blocked planning work to In progress
without exposing private blockers or implying availability. Both Policy scopes
retain their shared public In progress state and separate discussion identities.

Static Web Apps migration tooling is item #43 (`static-web-apps-migration`);
hosted functions are item #44 (`hosted-functions`). Both are Backlog / Not yet
available, without completion dates or public ETAs. Migration tooling aims to
assess an existing app, help move supported code/configuration, identify gaps and
manual steps, and validate the destination; the tool surface and transfer,
cutover, and rollback scope remain undecided. A Coming soon intake does not mean
tooling or a canvas migration path has shipped. Hosted functions are a separate
planned app-associated capability inspired by the Static Web Apps managed-functions
experience, not existing HTTP server hosting or manually provisioned external
Azure Functions. Runtime, hosting/resource model, languages, triggers, bindings,
routing, scaling, limits, costs, and lifecycle remain unselected. Neither item
promises feature parity or automatic Functions migration.

Ephemeral pull-request previews retain item #25 (`pull-request-previews`) and
In progress / Not yet available. They target temporary preview subresources for
PRs against an existing app's tracked branch, covering create/update/cleanup with
an intended stable per-preview URL; the broader contract remains under definition
and qualification. They are prioritized ahead of persistent grouping, without a
public delivery date. Grouping separate, isolated persistent staging/production
Builder apps is item #45 (`persistent-environment-grouping`), Backlog / Not yet
available. Its UI and resource model are undecided; a repository view may suffice
without a new ARM abstraction. Grouping does not promise deployment slots, managed
traffic splitting, automatic promotion, A/B routing, or shared state. Environment
labels do not qualify production workloads. Neither item has a completion date.

Planned outbound VNet integration is item #46 (`vnet-integration`);
private inbound endpoints are item #47 (`private-endpoint-support`). Both are
Backlog / Not yet available, without completion dates or public ETAs. Outbound
integration targets app access to dependencies in a customer-owned virtual network;
subnets, DNS, routes, egress permissions, integration model, regions, and limits
remain undefined. Inbound endpoints target private access to the app through a
customer private endpoint/Private Link experience; placement, approval, DNS,
public-access controls, regions, and limits remain undefined. Neither implies
automatic outbound connectivity or private management-endpoint access. No SKU,
pricing, or support guarantee has been selected.

Next.js App Router standalone is item #48 (`nextjs-app-router-standalone`),
In progress / Not yet available, without an ETA or completion date.
The [canonical sample](https://github.com/AzureAppService/app-service-builder-nextjs)
includes the [merged standalone asset-packaging correction](https://github.com/AzureAppService/app-service-builder-nextjs/pull/4)
and uses Next.js 16.4.4 with React/DOM 19.3.1. A separate bounded authenticated ARM
ZIP experiment in westus2 used build Node.js 24.20.0 / serving Node.js 24.22.1.
It demonstrated SSR, dynamic App Router routes, GET handlers, hydration/client
navigation, JS/CSS/public images, decoded optimized PNG/WebP, redirects, not-found
responses, and one proxy matcher. Code update, captured build/runtime
configuration, retained-artifact redeployment, and original-version rollback
also passed within that experiment. Server Action POSTs returned HTTP 500 in every phase.
This is newer evidence, not the earlier sample trial or unrestricted lifecycle
qualification. Request headers/cause were not recaptured; the older host mismatch
does not identify the responsible hop or proxy image. November 13 triage identified
the historical Server Action failures as occurring in West US 2 Production;
the proxy image and responsible hop remain unverified. No origin-check
exception or platform fix is included. ARM ZIP does not verify GitHub source
acquisition or push workflows. Runtime/ingress ownership, the exact version,
feature, and region contract, a Server Actions fix or explicitly approved
exclusion, dependency-advisory triage, and a maintained requalification gate
remain outstanding. Restart/crash recovery, Pages Router/static export,
ISR/revalidation, streaming/cache guarantees, Edge/custom servers, general proxy
behavior, other regions/versions, and production remain unqualified. The
implemented standalone path is partially qualified, not official support; local
CI and bounded hosted checks do not override current not-ready guidance or promote
generic combined hosting and generated-configuration onboarding.

The Azure CLI extension and native commands, Azure PowerShell, PostgreSQL database-primitive, and Azure
Activity Logs cards describe planned customer features without public ETAs.
Generic ARM requests and customer-owned database connections do not establish
delivery of those integrations; narrow management-event samples do not establish
comprehensive audit support. Configuration-file onboarding has bounded Public preview
availability while broader qualification remains unfinished. Copilot support still refers to the app canvas, and Azure
resource management to ARM rather than Azure portal integration.
Customer runtime metrics, custom domains,
managed secrets, pull-request previews, Enterprise Managed Users, and Key Vault
remain unpromoted. Secret-handling design completion is not feature delivery;
Key Vault remains an evaluation, not a promised integration. Replica snapshots
are not announced as delivered while shared-preview qualification is unverified.
Keep internal source URLs and implementation details out of generated pages.
Do not add an item merely because its name appears in planning notes when its
customer-facing scope is undefined.
Source alignment alone does not remove provisional labels. Review each item's
scope, current work status, and availability before setting `provisional: false`.
Retain the page-wide review notice while any visible item remains provisional.

Done items may omit an unknown completion date; never substitute a review date.
Known completion dates sort newest first, followed by undated Done items, with
ID as a tie-breaker. Undated history rows say "Completion date not recorded."
The board shows at most ten matching Done items;
search/availability filtering happens before that cap. `/roadmap/completed.html`
shows the full history as a compact chronological list, with summaries, availability,
completion dates, and discussion links. Its search and availability filters apply to
all completions; clicking a row opens the same reading panel as the board.
Discussion-count links open the panel directly at comments.
Both pages have explicit All items / Completed work navigation.
Editing an item does not change its completion date or imply GA. Moving it out of Done removes it
from the completed history. `completed` is a reserved ID. No fake completions are
seeded. When the original completion date is unknown, an explicitly approved
confirmation date may be used; the rationale must identify it as such.

Item numbers appear on cards, panels, search results and completed history.
Search accepts numbers such as `#21`. Never renumber existing items or reuse a
retired number; assign each new item the next unused number. Duplicate numbers,
including on drafts, fail the build.

Clicking the dimmed page outside a feature panel also closes it; clicks within
the panel keep it open.

The header search box accepts typing directly, with results dropping beneath it.
Cmd+K on Apple devices or Ctrl+K elsewhere focuses that same box.
It fetches `/search-index.json` once on demand,
matches article and roadmap titles/summaries/tags, and excludes drafts even in
local draft preview. Arrow keys select results while keeping typing focus in the
box; Enter opens the selected result. Escape, clicking outside, or moving focus
outside dismisses the dropdown. Without JavaScript, submitting the form opens
Articles and the normal
Roadmap navigation remains available. Search creates no view or discussion writes.
The blog uses a distinct open-book favicon with the complete enlarged Builder
mark; the original header/footer product artwork is unchanged.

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

## Resource and footer links

Edit `src/config/site.ts`, the single registry for resource, product, and footer links.
All current entries are ready. The pending-link mechanism remains available for
future destinations: pending entries have **no URL** and render with a
non-clickable "Coming soon" label.
Documentation links to <https://builder.appservice.azure.com/docs/>.
“Start building” in the footer and “Open Builder” in desktop/mobile
navigation link to <https://builder.appservice.azure.com>, using the shared product entry.
The homepage's primary action is “Browse articles”; it has no portal call to action.
The footer Microsoft wordmark is stored at `public/assets/brand/microsoft.png`,
downloaded unchanged from Microsoft's official website asset
<https://img-prod-cms-rt-microsoft-com.akamaized.net/cms/api/am/imageFileData/RE1Mu3b?ver=5c31>.
Footer links use the public Builder GitHub repository, Microsoft Privacy Statement,
and Microsoft's general website Terms of Use, all confirmed for this footer.
Roadmap has its own desktop/mobile navigation link, not a duplicate Resources
entry. Resources links to Documentation,
[Sample apps](https://builder.appservice.azure.com/docs/samples/), and the blog's
published Release notes section at `/release-notes.html`. Internal resource links
respect `BLOG_BASE_PATH` and stay in the same tab; external resource links open
in a new tab.

For a future pending entry, once its destination is confirmed, replace
`status: "pending"` with:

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

The root `builder.yaml` declares a static Node build at `/` and a web API at `/api`.
The static component runs:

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

Pages intentionally use file paths such as `/posts/introducing-app-service-builder.html` and
`/topics/engineering.html`. The checked-in Builder static router serves exact files
and directory prefixes; do not remove `.html` based on an assumed directory-index
rewrite. Its extensionless SPA fallback is not a general custom-404 contract.
`404.html` provides the local not-found experience.

**Builder production-environment preview:**
https://app-service-builder-blog-69b004c7.app.westus2.builderapps.dev/

The blog is deployed from this private repository's `main` branch in
Private Test Sub APP SERVICE BUILDER (`3e993fae-f7aa-4df2-8712-5fd25b5ea26c`),
resource group `rg-azure-app-service-builder-blog`, Builder location
`westus2`. Builder's non-secret `SITE_URL` variable supplies the actual HTTPS
origin for canonical and social-image URLs. Builder automatically deploys pushes
to `main`; GitHub validation is separate and does not gate that deployment.

The October 13 subscription migration created a fresh database, as approved for
this development preview; historical counts and votes were not copied. Existing
GitHub discussions and feature requests are unchanged. After the replacement
passed live checks, the user approved deleting the previous Builder app,
PostgreSQL server `asb-blog-pg-0444ff3f`, and resource group in Demo Three
(`7e574780-0f87-42e8-af8c-5e8cb7d3540a`). That deletion is complete; the previous
preview URL is retired. The new resource group has a **CanNotDelete** lock.
Removing it for future cleanup requires explicit approval.

On October 28, the staging Builder app was deleted and recreated with the same
name and resource group in the production service environment, West US 2.
PostgreSQL, its credentials, article counts, feature votes, and GitHub discussion
identities were preserved. The staging URL is retired. The resource-group
CanNotDelete lock was temporarily removed for the approved app deletion and
restored immediately afterward; the database's independent delete lock remained
in place throughout. Both site and API are deployed, and pushes to `main` now
target the production-environment app.

This remains a development/test preview, not a production workload or public
launch. The first article is excluded until editorial approval. Using Builder's
production service environment does not change its Private Preview development/
test-only restriction or provide a production SLA.

## Assets and structure

| Location | Purpose |
| --- | --- |
| `docs/blog-architecture.*` | Rendered diagram and editable architecture source |
| `src/content/posts/` | Year/month/post folders with Markdown/MDX and colocated media |
| `src/config/site.ts` | Site identity and resource, product, and footer destinations |
| `src/data/` | Author and topic registries |
| `.github/skills/` | Article drafting and publication-readiness guidance |
| `.github/workflows/validate.yml` | Automated, currently advisory pull request validation |
| `public/assets/authors/` | Author-supplied local photos, when provided |
| `src/pages/` | Static publication routes |
| `src/styles/global.css` | Shared design tokens and responsive layouts |
| `public/assets/brand/` | Original supplied App Service Builder SVG |
| `public/assets/illustrations/` | Original article concept artwork |
| `scripts/stage-builder.mjs` | Safe Builder artifact staging |
| `scripts/verify-output.mjs` | Generated-file, link, anchor, and draft checks |

The App Service Builder symbol was supplied by the project owner and is retained
unaltered. No logo license or right of redistribution is implied. Illustrations
were authored for this site; AKS blog content and imagery are not copied.
