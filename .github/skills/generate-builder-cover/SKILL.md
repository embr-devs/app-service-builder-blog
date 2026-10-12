---
name: generate-builder-cover
description: "Create or revise a consistent App Service Builder blog cover image. Use when drafting a post, generating an article illustration, customizing cover imagery, or applying the blog palette and visual standards to a cover."
---

# Generate an App Service Builder article cover

Create an original article-specific cover that belongs to this publication.
This skill generates SVG artwork directly in the repository. It does not call
an image model, provision a service, or pretend a prompt is a finished image.
No paid generation service or external account is required.

## Read the actual standard

Read `DESIGN.md`, especially Article cover standard, and the existing artwork:

- `public/assets/illustrations/manifest.svg`
- `public/assets/illustrations/workflow.svg`
- `public/assets/illustrations/layers.svg`

Also read `src/content.config.ts`, `src/pages/posts/[slug].astro`,
`src/components/PostCard.astro`, `src/pages/index.astro`, and
`src/layouts/SiteLayout.astro`. Confirm the image paths, allowed IDs, alt-text
mapping, crops, and social metadata before changing anything.
`DESIGN.md` is the single authority for the palette and illustration rules;
do not maintain a second competing color table here.

## Turn the article into a visual brief

Read the actual article or supplied outline. Identify one concrete idea the
reader should remember; depict that idea, not a generic cloud computing scene.
Use the author's supplied subject, references, objects, or composition when
compatible with the standard. Do not make the author supply a visual brief if
the article already supplies enough context.

Default to violet. The author can request sage or sand, different objects, a
different metaphor, or a different arrangement within the same visual language.
For example, a revision can say "show two deployment paths converging into one
serving window, in sage" without changing the publication's style.
Keep the 960 x 680 canvas, central crop-safe subject, approved palette,
geometric linework, sparse labels, and safety/accessibility constraints fixed.
If the requested treatment conflicts, explain the conflict and ask for the
material editorial decision rather than silently ignoring the author or rules.

Treat supplied images as references only when publication/use rights are clear.
Never copy another blog's artwork, imitate a named living artist, invent logos,
or disclose private article text to an external generation service. If a future
request explicitly needs an image model, obtain approval for the service,
data destination, and any cost; still apply this standard and register a
compatible local asset. The current SVG-only renderer does not accept a PNG
just because it has been renamed to .svg.

## Draw and integrate a real asset

1. Choose a stable lowercase-hyphenated cover ID, normally the article slug.
   Save actual SVG markup as `public/assets/illustrations/<cover-id>.svg`.
   Do not overwrite another article's shared illustration to customize one post.
2. Compose an opaque, self-contained 960 x 680 illustration. Follow the approved
   palette, central safe region, strokes, and typography in `DESIGN.md`.
   Prefer no text; label conceptual relationships only when useful and accurate.
   Include a useful SVG `<title>`. No scripts, event attributes, `foreignObject`,
   animation, remote references, embedded raster data, or external fonts.
3. Register the new ID in the `image` enum in `src/content.config.ts` and add its
   descriptive alt text to `illustrationAlts` in `src/pages/posts/[slug].astro`.
   Do not weaken validation to accept arbitrary strings. Set the article's
   `image` frontmatter to that ID; keep `draft: true`.
4. Preserve the existing rendering contract: cards and featured art use the
   same local SVG and decorative empty alt text; the article uses informative
   alt text; social metadata uses the same image URL. Never invent new
   frontmatter properties or leave an unwired asset/prompt as "complete."
5. Reuse an existing registered cover only if the author explicitly chooses
   reuse. Honor an explicit request for no cover; report that choice rather
   than generating unwanted artwork. If the article is not ready to support
   an honest visual, report the blocker, not a success-shaped placeholder.

## Verify the actual artwork

Check the SVG parses as XML, contains only approved colors, has the specified
dimensions/viewBox, and has no unsafe/external content. Check factual labels,
rights/provenance, and crop-safe placement. Inspect the rendered output rather
than declaring that valid markup establishes a good cover.

Run from the repository root:

```bash
npm run check
npm test
npm run build
npm run verify:output
```

Production excludes drafts. Preview the actual unpublished article without
changing visibility:

```bash
BLOG_PREVIEW_DRAFTS=1 npm run dev -- --port 4322
```

Use an unused port, visit `/posts/<slug>.html`, and stop only the server started
for this check. Inspect at desktop and narrow mobile sizes in both themes.
Also inspect the SVG at full 960 x 680, centered square, and centered 1.95:1
wide crops; do not publish a draft or change featured ownership just to preview
its cover on the homepage. The central metaphor must remain understandable
when cropped and scaled; important labels cannot become tiny or truncated.
Verify image loading, article alt text, no overflow, palette compliance, and
the article's image/social URL wiring.

## Hand off

Return the asset and article paths, visual concept, chosen palette family,
alt text, and actual checks performed, with any unresolved editorial decision.
Explain how the author can request a subject/composition revision while
preserving the standard. Do not commit, push, deploy, or publish without
explicit permission. Use `../review-builder-article/SKILL.md` for release review.
