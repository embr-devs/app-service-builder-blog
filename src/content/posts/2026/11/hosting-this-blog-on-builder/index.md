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

This blog is also a Builder app. Astro generates its static pages; a small Node
API handles article views and feature-request votes, with PostgreSQL storing
that changing data.

Builder hosts the frontend and API; the database is managed separately.
Keeping those jobs distinct means a reader does not need a working database
just to read an article.

## Why we chose Builder

We want to dogfood our own product, so hosting the Builder blog on Builder was
the logical choice. We trust Builder to run this blog, and running it publicly
is a practical way to prove that it works for this application.

Publishing articles, deploying changes and connecting the database put real
needs into the workflow, beyond a one-off demo. We use what we build and let
that experience inform what needs to improve.

As new Builder features become available, we'll keep adding relevant
capabilities to the blog application and sharing what we learn here.

One possible future enhancement is moving the blog's database to a
platform-managed PostgreSQL option on Builder, if and when one is available
and meets our needs. The
[PostgreSQL database primitive roadmap item](/roadmap.html?item=postgres-db-primitive#feature-postgres-db-primitive)
tracks related work; its provisioning, lifecycle and operational ownership
are still being qualified.

## The app in Builder's architecture view

![Real Builder portal architecture view: the app branches to a ready static site and a ready web API at /api, with a dashed connection from the API to an active PostgreSQL profile. The default app URL is fully redacted.](./media/builder-portal-architecture.png)

The portal shows the components and PostgreSQL dependency added through
Connections. We've redacted the default URL to direct readers to the public
[builder.appservice.azure.com/blog/](https://builder.appservice.azure.com/blog/)
address, where Front Door routes requests to the Builder app.

The **Active** connection badge reflects configuration state; it is not a
substitute for testing the API's actual database operations.

The fuller diagram adds Front Door, builds and the separate GitHub/Giscus
integrations, which sit outside that portal view.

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

Markdown or MDX in Git builds into article pages, archives, topics, search data
and assets. The article body is served without a database query.

Dynamic features are progressive additions. If the view API fails, the page says
that views are unavailable instead of presenting a fabricated zero. If voting
fails, feature descriptions and their GitHub discussion links remain useful.
Comments use Giscus, and the public issue feeds come from GitHub; neither is a
database feature that Builder supplies automatically.

Posts marked `draft: true` are excluded from production output. Dates do not
schedule publication; development-only preview renders drafts without making
them public.

## Describe two outputs, not two unrelated apps

Here is the blog's [static-plus-HTTP manifest](https://builder.appservice.azure.com/docs/guides/builder-yaml/),
with the application name omitted:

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

These scripts belong to this repository, so this is not a standalone template.
The static script stages the generated `dist` beneath Builder's build
destination; the API script packages the server, dependencies and
published-article allowlist.

The [manifest contract](https://builder.appservice.azure.com/docs/guides/builder-yaml/#separate-source-build-output-and-public-urls)
distinguishes source directories, output and URL paths: `path: /api` is a route,
not a directory. A successful frontend build does not prove API startup or
database access.

## Passwordless still means permissions

Only the server-side API imports the database adapter. The blog's named
PostgreSQL connection in Builder's **Connections** feature supplies:

| Connection setting | API environment variable | What it identifies |
| --- | --- | --- |
| Host | `PGHOST` | The separately managed PostgreSQL server |
| Database | `PGDATABASE` | The blog's existing application database |
| User | `PGUSER` | A restricted database role mapped to the app identity |

With `PG_AUTH_MODE=managed-identity`, the adapter uses the app's system-assigned
identity to obtain a PostgreSQL token, not a stored database password. Moving
these settings into a named connection required no SQL changes.

That does not make database access automatic. The external server needs Entra
authentication, a database role mapped to the app principal, appropriate
schema/table privileges and reachable networking. An Azure management role is
not a PostgreSQL table grant. Builder's
[managed-identity guidance](https://builder.appservice.azure.com/docs/guides/managed-identity/)
describes the app identity; the destination still owns its access rules.

The adapter verifies remote TLS certificates and obtains tokens for new
physical database connections. Identity failures are errors, never silent
password fallbacks; token refresh matters beyond the first query.

The [connection contract](https://builder.appservice.azure.com/docs/guides/connect-to-services/)
keeps those settings at server runtime rather than passing connection-owned
values into component builds. Ordinary app variables have their own behavior;
do not treat every setting as runtime-only. Database details and credentials
must never be embedded in Astro-generated browser assets.

Saving the connection does not provision PostgreSQL, create database roles or
test a query. The app still owns its SDK calls and data access.

## The public path is a separate routing decision

Front Door proxies the public `/blog/` prefix to the app's `/` and `/api`
component mounts. This separately configured route is not a custom-domain
capability automatically enabled for Builder apps.

The site must also generate prefix-aware URLs. Its build-time `BLOG_BASE_PATH`
is `/blog/`, while `SITE_URL` is the public origin without that path. Navigation,
assets and API requests use the prefix. Discussion identifiers deliberately
retain their original unprefixed article paths so routing changes do not create
new discussion identities.

A reverse proxy alone cannot repair HTML built for a different base path.
Likewise, a correct asset path does not prove that the API accepts writes from
the browser's public origin. Routing and origin policy are separate contracts.

## Verify the boundaries separately

Verify each boundary, not just the homepage:

| Boundary | Check | What a failure suggests |
| --- | --- | --- |
| Static output | Open an article directly and load its cover, styles and search | Build output or public-base mismatch |
| API routing | Request the public API health route | Proxy, startup or database-health failure |
| Identity and data | With authorization, verify a bounded operation and its persisted result | Identity mapping, permissions, networking or token lifecycle |
| Optional integrations | Confirm GitHub/Giscus failure does not hide article text | App-owned fallback behavior |
| Publication | Confirm an unpublished slug has no production page | Content-selection regression |

Health does not prove every table privilege or interaction. For state-changing
features, verify an authorized test operation's data result.

Static reading stays simple; the API, database and edge route bring distinct
operational responsibilities. Builder hosts the outputs; the app owns its data,
authorization, integrations and failure experience.

Finally, public accessibility is not production qualification. Builder's
[preview guidance](https://builder.appservice.azure.com/docs/resources/feature-status/)
limits the service to development and test workloads, without a financially
backed SLA. This blog is a concrete architecture example, not an exception to
those limits.

To try this pattern, start with the
[frontend-plus-API samples](https://builder.appservice.azure.com/docs/samples/#combine-a-frontend-and-api)
and identify what is static, what needs server code, where durable data lives
and what should work when an optional dependency fails.

We'd love to see you build something similar on Builder for your own content.
If you already have a personal blog running somewhere else, a separate
development/test copy is a great place to start testing Builder today.
Keep your current blog serving readers while you try its source, build output,
pages and images on Builder.

Start with the content and add an API or external database only if your blog
needs one. Use this blog as a concrete example of the pattern, make a small
change of your own, and see how the workflow fits the way you want to publish.
