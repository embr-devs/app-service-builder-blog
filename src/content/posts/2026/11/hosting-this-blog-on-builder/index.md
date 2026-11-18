---
title: "How this blog runs on App Service Builder"
summary: "A static reading experience, a small Node API, and an external database: the architecture behind this blog, including what Builder hosts and what the app still owns."
date: 2026-11-16
author: jordan-selig
tags: [engineering, developer-experience]
featured: false
draft: true
demo: false
image:
  src: ./media/cover.svg
  alt: "A reading window branches into a static document and an API window, with a separate database below the API."
---

<!-- Editorial status and remaining author decisions are recorded in the review PR.
Date remains a provisional drafting-date placeholder. Keep draft: true until
explicit publication approval. Architecture is grounded in source and repository
operating notes, not a fresh inspection of cloud runtime configuration. -->

This blog is also a Builder app. The pages you read, the article view counts
and the feature-request votes make it a useful example of an application that
is mostly static, but not entirely.

An article can be generated once and read many times. A view count or a vote
has to change after the page ships. Putting both behind one application URL
does not mean they need the same implementation.

This blog separates those jobs. Astro generates the reading experience as static
HTML. A small Node API handles article views and feature-request votes.
PostgreSQL stores that changing data. Builder hosts the static frontend and HTTP
backend; the database is a separately managed dependency.

That boundary is the useful part of this design. A reader should not need a
working database just to read an article.

## Why we chose Builder

We want to dogfood our own product, so hosting the Builder blog on Builder was
the logical choice. We trust Builder to run this blog, and running it publicly
is a practical way to prove that it works for this application.

It also gives us a reason to use the product beyond a one-off demo. Publishing
an article, deploying a change and connecting the API to its database put real
application needs into the workflow. That is the point of dogfooding: use what
we build and let that experience inform what needs to improve.

As new Builder features become available, we'll keep adding relevant
capabilities to the blog application and sharing what we learn here.

One possible future enhancement is moving the blog's database to a
platform-managed PostgreSQL option on Builder, if and when one is available
and meets our needs. The
[PostgreSQL database primitive roadmap item](/roadmap.html?item=postgres-db-primitive#feature-postgres-db-primitive)
tracks related work; its provisioning, lifecycle and operational ownership
are still being qualified.

The architecture below shows what that trust rests on for this app. It is a
specific working use case, not a claim that every workload has been qualified;
the preview guidance at the end still applies.

## The app in Builder's architecture view

![Real Builder portal architecture view: the app branches to a ready static site and a ready web API at /api, with a dashed connection from the API to an active PostgreSQL profile. The default app URL is fully redacted.](./media/builder-portal-architecture.png)

The portal shows the static and web components and the PostgreSQL dependency
added through Connections. We've redacted the default app URL because we want
readers to use the blog's public
[builder.appservice.azure.com/blog/](https://builder.appservice.azure.com/blog/)
address. Front Door provides that public entry point and routes requests to
the Builder app.

The **Active** connection badge reflects configuration state; it is not a
substitute for testing the API's actual database operations.

Front Door, the content build and the GitHub/Giscus integrations sit outside
that portal view. The fuller diagram below adds those relationships.

## A closer look at the architecture

![Detailed blog architecture: GitHub source feeds advisory validation, a draft-filtering static build and an API package. A reader reaches the Astro site at / and Node API at /api through the separate Front Door /blog route. The API has a database-checking health route, receives runtime settings from a named PostgreSQL connection, obtains a token with managed identity and connects to external PostgreSQL over verified TLS. Public GitHub feeds and browser-loaded Giscus comments are separate integrations.](./media/blog-architecture.svg)

The reading path is **browser to Front Door to static pages**. Stateful requests
take **browser to Front Door to the Node API**, which uses the named connection
for settings and its managed identity for authentication to PostgreSQL.
The API's `/api/health` route checks database reachability.

GitHub source also has a separate build path: unpublished articles are filtered
out of the static build, and the API package receives the published-article
allowlist. GitHub validation is advisory, not a deployment gate. Public GitHub
feeds reach the API separately, while Giscus loads in the reader's browser;
neither uses the app's managed identity to access PostgreSQL.

## Keep reading off the database path

Articles are Markdown or MDX in Git, with shared author profiles and a small set
of registered topics. The build produces article pages, an archive, topic pages,
search data and local assets. The browser does not query PostgreSQL to fetch
the article body.

Dynamic features are progressive additions. If the view API fails, the page says
that views are unavailable instead of presenting a fabricated zero. If voting
fails, feature descriptions and their GitHub discussion links remain useful.
Comments use Giscus, and the public issue feeds come from GitHub; neither is a
database feature that Builder supplies automatically.

Static generation also makes publication an explicit source decision. In this
site, a post marked `draft: true` is excluded from production output. A future
date is not a scheduler. The development-only preview can render drafts without
making them public.

## Describe two outputs, not two unrelated apps

The blog uses Builder's [static-plus-HTTP app shape](https://builder.appservice.azure.com/docs/guides/builder-yaml/).
This is the relevant manifest structure, with the application name omitted:

```yaml
components:
  - name: site
    role: static
    platform: nodejs
    build: npm ci && npm run build:builder
    output: dist
    path: /
  - name: api
    role: web
    platform: nodejs
    build: npm ci && npm run build:api
    path: /api
    run:
      port: 8080
      start: node api/server.mjs
      healthCheckPath: /api/health
      healthCheckStatusCodes: [200]
```

This is an implementation excerpt, not a standalone template: the two named npm
scripts are part of this app. The static script generates the site and stages
`dist` beneath Builder's build destination. The API script packages the Node
server, its runtime dependencies and the published-article allowlist.

The [manifest contract](https://builder.appservice.azure.com/docs/guides/builder-yaml/#separate-source-build-output-and-public-urls)
distinguishes source directories, build output and URL paths. `path: /api` is a
route, not a directory to copy. A successful frontend build also says nothing
about whether the API can start or reach its database.

## Passwordless still means permissions

Only the server-side API imports the database adapter. The blog's current
deployment notes describe a named PostgreSQL connection in Builder's
**Connections** feature. It supplies the existing API's settings at runtime:

| Connection setting | API environment variable | What it identifies |
| --- | --- | --- |
| Host | `PGHOST` | The separately managed PostgreSQL server |
| Database | `PGDATABASE` | The blog's existing application database |
| User | `PGUSER` | A restricted database role mapped to the app identity |

These are connection settings, not a database password. The API's
`PG_AUTH_MODE` setting selects managed-identity authentication, and its
server-side adapter uses the app's system-assigned identity to obtain a
PostgreSQL token. Moving the three settings into a named connection does not
require rewriting the SQL queries or changing where the API reads them.

That does not make database access automatic. The external server needs Entra
authentication, a database role mapped to the app principal, appropriate
schema/table privileges and reachable networking. An Azure management role is
not a PostgreSQL table grant. Builder's
[managed-identity guidance](https://builder.appservice.azure.com/docs/guides/managed-identity/)
describes the app identity; the destination still owns its access rules.

The adapter checks remote TLS certificates and obtains a usable token for new
physical database connections. If identity authentication fails, it reports an
error instead of quietly falling back to a stored password. Token refresh and
connection-pool behavior matter beyond the first successful query.

The [connection contract](https://builder.appservice.azure.com/docs/guides/connect-to-services/)
keeps those settings at server runtime rather than passing connection-owned
values into component builds. Ordinary app variables have their own behavior;
do not treat every setting as runtime-only. Database details and credentials
must never be embedded in Astro-generated browser assets.

Builder records the connection; the app still owns its SDK calls and data
access. It does not provision this PostgreSQL server, create the database role
or test a query merely by saving the connection. Those responsibilities remain
separate from the convenience of having the dependency represented in the app.

## The public path is a separate routing decision

Readers access the blog at
[builder.appservice.azure.com/blog/](https://builder.appservice.azure.com/blog/).
The app's physical component mounts remain `/` and `/api`.
A separately configured Front Door route proxies the public blog prefix to
that layout. This is not a custom-domain capability automatically enabled
for Builder apps.

The site must also generate prefix-aware URLs. Its build-time `BLOG_BASE_PATH`
is `/blog/`, while `SITE_URL` is the public origin without that path. Navigation,
assets and API requests use the prefix. Discussion identifiers deliberately
retain their original unprefixed article paths so routing changes do not create
new discussion identities.

A reverse proxy alone cannot repair HTML built for a different base path.
Likewise, a correct asset path does not prove that the API accepts writes from
the browser's public origin. Routing and origin policy are separate contracts.

## Verify the boundaries separately

The useful verification is a small matrix, not a homepage screenshot:

| Boundary | Check | What a failure suggests |
| --- | --- | --- |
| Static output | Open an article directly and load its cover, styles and search | Build output or public-base mismatch |
| API routing | Request the public API health route | Proxy, startup or database-health failure |
| Identity and data | With authorization, verify a bounded operation and its persisted result | Identity mapping, permissions, networking or token lifecycle |
| Optional integrations | Confirm GitHub/Giscus failure does not hide article text | App-owned fallback behavior |
| Publication | Confirm an unpublished slug has no production page | Content-selection regression |

A health response is not proof of every table privilege or every user
interaction. For a state-changing feature, use an authorized test operation
and verify the expected data result rather than treating a healthy process
as evidence that every write path works.

The tradeoff is deliberate: static reading stays simple, while the API,
database and edge route introduce distinct operational responsibilities.
Builder hosts the application outputs; the app still owns its data model,
authorization, integrations and failure experience.

Finally, public accessibility is not production qualification. Builder's
[preview guidance](https://builder.appservice.azure.com/docs/resources/feature-status/)
limits the service to development and test workloads, without a financially
backed SLA. This blog is a concrete architecture example, not an exception to
those limits.

If your app has the same shape, start with the
[frontend-plus-API samples](https://builder.appservice.azure.com/docs/samples/#combine-a-frontend-and-api)
and make the boundaries explicit: which files are static, which requests need
server code, where durable data lives, and what should still work when an
optional dependency is unavailable. That is the pattern to take from this
blog, whether you are building a publication, a dashboard or a small tool.

We'd love to see you build something similar on Builder for your own content.
If you already have a personal blog running somewhere else, a separate
development/test copy is a great place to start testing Builder today.
Keep your current blog serving readers while you try its source, build output,
pages and images on Builder.

Start with the content and add an API or external database only if your blog
needs one. Use this blog as a concrete example of the pattern, make a small
change of your own, and see how the workflow fits the way you want to publish.
