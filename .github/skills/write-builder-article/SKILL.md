---
name: write-builder-article
description: "Draft or improve a valuable App Service Builder blog article and onboard its author. Use when asked to write or schedule a post, structure a tutorial or engineering note, add an author profile, photo, or social links, or prepare a draft in this repository."
---

# Write an App Service Builder article

Work in this repository's Git-authored Astro/MDX blog. Produce original, useful
writing and an honest draft, not an automatic publication or cloud deployment.
An editor can onboard an author; the author does not need to edit their profile
for every post.

## Read the real contracts first

Read these paths relative to the repository root before writing:

- `src/content.config.ts`: supported frontmatter and validation.
- `src/data/authors.ts` and `src/lib/authors.ts`: profile fields and URL/asset rules.
- `src/data/topics.ts`: available topic IDs.
- `src/lib/posts.ts`, `src/lib/format.ts`, and `README.md`: visibility and routes.
- A representative article in `src/content/posts/`, without copying its prose.
- `src/config/site.ts`: pending resource destinations are not confirmed URLs.

Repository code is authoritative if this guidance drifts. Surface any mismatch;
do not invent fields, silently relax validation, or promise unsupported features.

## Establish the reader's payoff

Use the supplied brief to identify the reader, their starting knowledge, the
specific problem or decision, and what they will know or be able to do afterward.
Ask only for material missing facts; do not make the author repeat existing details.

Pick the structure that fits the work, not a mandatory marketing template:

| Article | Useful shape |
| --- | --- |
| Tutorial | Outcome, prerequisites, ordered steps, expected result, verification, common failures, safe cleanup, next reading |
| Engineering note | Problem and constraints, alternatives, decision and tradeoffs, concrete evidence, limitations, takeaway |
| Product update | Verified change, who it affects, availability and limitations, a concrete example, migration/action if needed, primary sources |

Every article must offer at least one concrete contribution: a tested example,
a reusable pattern, an explained tradeoff, or a supported insight. A generic
overview with "App Service Builder" substituted into it is not enough.

## Set up the author once

Find or add a stable lowercase-hyphenated author ID in `src/data/authors.ts`.
Reuse an existing profile rather than duplicating the same person. Confirm their
display name and any role/employer wording; never infer professional details.

Required fields are `name` and one to three letter/number `initials`. Optional
fields are `role`, `photo`, `linkedin`, and `github`. Omit optional values when
they have not been supplied; do not populate them with guesses or placeholder links.

- `photo` is a local path such as `/assets/authors/author-id.webp`, with the actual
  file committed under `public/assets/authors/`.
- Accepted photo extensions: `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, `.svg`.
  Use an author-supplied image they permit to be published. Favor a reasonably
  compressed square image; confirm the circular crop works at small sizes.
- Do not scrape LinkedIn or hotlink a remote avatar. If the author supplies their
  GitHub/profile image, store an approved local copy; do not fetch one unasked.
- LinkedIn must be a direct `https://www.linkedin.com/in/<profile>` or
  `https://linkedin.com/in/<profile>` URL.
- GitHub must be a direct `https://github.com/<username>` URL.
- Remove tracking queries/fragments and never include credentials. Confirm the
  supplied links identify the intended person; URL validation alone cannot do that.

Photos, roles, and optional links appear in the article and featured-story bylines.
Absent photos use initials; absent roles or social links do not create empty UI.
The build rejects missing local photo files and invalid profile URLs.

Each article references only `author: <author-id>`. A shared-profile edit applies
to that author's articles on the next build.

## Create a draft with supported metadata

Use `src/content/posts/YYYY/MM/<lowercase-hyphenated-slug>/index.md` or `index.mdx`,
with post-specific images in the adjacent `media/` folder. Year/month must match
the frontmatter publication date in UTC. Slugs must be globally unique, including
drafts; do not override the content ID in frontmatter. Public routes stay
`/posts/<slug>.html`, independent of the source folders. Use the site's route
conventions for all internal article/topic links.

The following is a template, not real identity, publication data, or a runnable
post until its placeholders are replaced:

```yaml
---
title: "<specific title describing the reader's benefit>"
summary: "<one or two useful sentences, not hype or a duplicate title>"
date: <editor-confirmed publication date in YYYY-MM-DD>
author: <existing-or-confirmed-author-id>
tags: [<valid-topic-id>]
featured: false
draft: true
demo: false
---
```

Keep new work `draft: true`. If the publication date is undecided, obtain an
explicit provisional date and record that it needs confirmation; never silently
invent a release date. Use `demo: true` only for genuinely synthetic/sample content,
and label it in the prose too. Do not strip demo labels from the seeded articles
to make them appear real.

The date controls display, sorting, and the source folder, not publication time.
A future `date` alone does not keep `draft: false` content private.

### Optional scheduled publication

After explicit editorial/publication approval, use a quoted `publishAt` timestamp:

```yaml
date: 2026-11-12
publishAt: "2026-11-12T09:00:00-05:00"
draft: false
```

This is an example, not authorization or a date to assign to real content.
Confirm the intended instant and timezone with the editor; account for daylight
saving on that date. Require `Z` or an explicit offset. Invalid nonempty
timestamps fail validation. An omitted/null/blank `publishAt` means no schedule:
`draft: false` publishes on deployment. `draft: true` always stays unpublished,
even after the timestamp. Never set `draft: false` solely to arrange a preview.

Before the build cutoff, a scheduled article has no production route and is absent
from discovery, related links, search, `publication.json`, and API article
allowlists. Preview drafts and future scheduled posts using the development-only
flag below; search and the public manifest still omit them, and unpublished posts
do not show comments or engagement counts. Public/imported media is not an
embargo mechanism and must contain no confidential material.

Read the scheduling/setup/recovery section of `README.md` before promising an
automatic release. The opt-in workflow polls hourly, requests a fresh Builder
build only for missing due articles, and preserves native auto-deploy.
Publication follows deployment and can be delayed; it is not exact-time delivery.
Both Builder components require the same `BLOG_PUBLICATION_CUTOFF`; scheduled
packaging without that configured value fails. Local single builds default to
the current time. Do not invent a future cutoff to force an early production
build or independently change either component's cutoff.

Unattended publishing is not operational until the separately approved OIDC
identity, app-scoped Contributor, repository variables, initial manifest rollout,
and live test are complete. Do not create access, enable the workflow, or deploy
as an incidental part of drafting. If setup is incomplete, report that blocker.
Reschedule/cancel a future release through a reviewed metadata PR. Changing a
live post's schedule does not remove existing output until another deployment.
Featured-post uniqueness still applies; do not silently replace another feature.

`image` is optional and contains a colocated SVG path plus meaningful alt text:

```yaml
image:
  src: ./media/cover.svg
  alt: "<describe the cover's concrete idea>"
```

The cover filename must be lowercase-hyphenated. No shared image-ID registry or
template edit is needed; Astro validates the asset and emits its URL for article,
card, featured, and social use. Use Markdown image syntax with `./media/...`
for body screenshots/diagrams in both Markdown and MDX. For JSX, import the asset
and use Astro's `Image` component; literal relative `<img src>` paths are not
asset imports. Never prefix Astro-generated asset URLs a second time.
Keep shared brand and author assets in their existing public directories.

As part of drafting a new article, invoke
`generate-builder-cover` by default (or read and follow
`../generate-builder-cover/SKILL.md` if skill invocation is unavailable).
Generate and integrate a new article-specific SVG using the Article cover
standard in `DESIGN.md`. Honor an explicit no-cover or reuse request.
The author can supply a visual brief or revise the subject, composition, and
approved palette family; do not ask for input already supplied by the article.
Do not stop at a prompt: deliver the colocated asset and set its source and alt
text in frontmatter as described by the cover skill.
Do not claim a concept illustration is a real product screenshot.
Only one published article may be featured; do not replace it without editorial
direction. New topic IDs need an intentional registry change, not free-form tags.

## Write for comprehension and trust

- The layout supplies the H1 from `title`. Start the body with context and payoff,
  then H2 sections; use H3 only beneath a relevant H2. Avoid a second H1.
- Be direct and specific. Explain unfamiliar terms on first use, keep paragraphs
  focused, and use descriptive link text. Do not pad to a word-count target.
- Include language-tagged, copyable code fences. State working directory, tool
  versions, permissions, configuration, expected output, and verification where
  they matter. Separate conceptual examples from tested commands.
- Explain relevant error paths and limitations. Clearly warn about cost,
  destructive cleanup, or permissions; do not execute those actions without
  explicit authorization.
- Prefer current primary sources and link them next to the claims they support.
  Distinguish local build evidence from successful live deployment.
- Never fabricate releases, availability, SLAs, customers, quotes, benchmarks,
  pricing, performance outcomes, or product capabilities. Unsupported important
  claims are a blocker, not an invitation to confident prose.
- Treat preview status and limitations as facts requiring current confirmation.
  A staging docs address is not automatically an approved public documentation URL.
- Protect secrets, personal/customer data, and unpublished product information.
  A private Git repository does not make generated blog pages private.
- Use original or permitted imagery, useful alt text, and text equivalents for
  screenshots/diagrams. Do not rely on color alone or insert arbitrary MDX scripts.
- Do not add `#` placeholder links. Keep unknown site resources pending in their
  registry; unresolved essential article links must be fixed before publication.

## Verify the draft, then hand it off

Run from the repository root:

```bash
npm run check
npm test
npm run build
npm run verify:output
```

A passing production build does **not** prove a draft body rendered: drafts are
excluded. Review unpublished writing without changing its visibility metadata:

```bash
BLOG_PREVIEW_DRAFTS=1 npm run dev -- --port 4322
```

Use an available port and the printed loopback URL. Open the exact
`/posts/<slug>.html` route. This flag applies only to development; production
builds always exclude drafts and future scheduled posts. The preview is marked
noindex and visibly identified.
Stop verification-only servers afterward; do not stop a user's existing server.

Inspect the title/summary, author/photo/links, TOC, code, images, and internal
links on desktop and mobile in both light and dark themes. Actually test tutorial
examples in an appropriate, authorized environment; do not provision resources or run costly/destructive
commands merely to complete a checklist. Record commands not run and why.

Apply the gates in `../review-builder-article/SKILL.md`. Return the draft path,
reader payoff, author ID, evidence checked, actual validation results, and any
remaining editorial decisions, `publishAt`/timezone if supplied, and operational
scheduling prerequisites. Do not change `draft` to false, commit/push, or
deploy merely because the draft is written; those actions need an explicit request.

When a Git submission is requested, use a feature branch and pull request rather
than pushing directly to `main`. Wait for **Blog validation** to pass before
merging; its production build still does not render unpublished drafts. CI is
currently advisory because GitHub plan eligibility prevents private-repo branch
protection. Do not claim that merge gates are enforced.
