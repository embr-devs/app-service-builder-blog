# Publication design

The approved visual world is a modern engineering publication. Reading and discovery
lead; the site is not a product-launch page or a copy of the AKS blog layout.

## Visual authority

Preserve `public/assets/brand/app-service-builder.svg` as supplied. Use the existing
tokens in `src/styles/global.css`; do not invent per-component palettes.

- White reading surfaces, dark ink, and accessible muted text.
- Restrained violet accents connected to the supplied symbol.
- Pale violet, sage, and sand fields belong to original concept illustrations.
- Segoe UI/Aptos/system fallback typography; monospace only for code and notation.
- Spacious hierarchy, light rules, square editorial imagery, restrained corner radii.

The dark reading palette uses deep ink surfaces, pale text, and restrained violet
links, preserving the same layout and unaltered artwork. Light/dark preference
defaults to the system, with an accessible header control and local persistence.
Both palettes and their code-token colors must meet the reading contrast floor.

## Article cover standard

New covers are original, locally authored SVG concept illustrations, not stock
photos, product screenshots, or output from a configured image-model service.
The authoring assistant draws the SVG using the
`generate-builder-cover` skill; no cloud generation account is required.
Use the three existing illustrations as visual references, not templates to
copy indiscriminately. Existing artwork is retained unchanged.

Each article owns its cover and supporting images in
`src/content/posts/YYYY/MM/<slug>/media/`, alongside `index.md` or `index.mdx`.
Cover source and informative alt text live in that article's `image` frontmatter.
Astro emits imported media with prefix-aware asset URLs; shared branding and
author photos remain in their public asset directories. Storage organization
does not change `/posts/<slug>.html` URLs or discussion/engagement identities.

### Fixed visual language

- Canvas: `960 x 680`, with `viewBox="0 0 960 680"` and an opaque background.
- Style: restrained geometric engineering illustrations; flat shapes, fine
  outlines, generous negative space, and one clear article-specific metaphor.
  Use simple folders, windows, layers, connectors, or other relevant objects,
  not generic robots, neon clouds, photorealism, or glossy 3D renders.
- Linework: 2px primary outlines, 1px background guides, 3px emphasis; restrained
  8-12px corner radii. A subtle downward shadow is optional, not required.
- Composition: one focal object or a small related group. Keep the essential
  subject in the central `x=180..780, y=120..560` region, where it survives
  centered square and wide card crops. Peripheral details must be expendable.
- Typography: prefer no embedded text. If needed, use short factual labels in
  Segoe UI/system sans-serif at least 24px; Consolas/monospace only for code.
  Do not bake the article title, dates, author name, marketing copy, or a
  purported product UI into the cover. Explain technical details in the article.
- Accessibility: use shape/position as well as color, maintain 4.5:1 contrast
  for informative labels, include an SVG title and descriptive article alt
  text. Keep the same opaque illustration in light and dark reading themes.
- Assets: self-contained SVG with no scripts, event handlers, animation,
  `foreignObject`, remote references, embedded raster data, or external fonts.
  Do not redraw or invent Builder/Microsoft/partner logos.

### Approved palette

Choose one family per cover. Use only the listed family colors plus white
`#FFFFFF` and common dark ink `#202636`; use opacity for subtle guides/shadows,
not new arbitrary shades. Violet is the default. Sage and sand provide
editorial variety without changing the illustration language.

| Family | Background | Light shape | Mid shape | Outline | Dark ink |
| --- | --- | --- | --- | --- | --- |
| Violet | `#F0ECF8` | `#E7DDF4` | `#DACBEE` | `#947CB8` | `#442679` |
| Sage | `#EAF2ED` | `#D3E3D9` | `#C1D7C8` | `#728E7C` | `#365943` |
| Sand | `#F3EEE5` | `#E7D8BD` | `#D8C5A7` | `#AE9272` | `#715C41` |

Authors can customize the subject, metaphor, objects, composition, and approved
palette family, or supply a permitted reference image. The fixed style,
dimensions, safety, and accessibility rules remain. An exception requires an
explicit editorial decision, not a prompt that silently overrides the standard.
Screenshots and explanatory diagrams in the article body are separate evidence,
not subject to cover styling that would obscure their meaning.

For the Agentic Thinking podcast post, the author explicitly selected the
episode's original YouTube thumbnail instead of a concept illustration. Store
the approved JPEG locally with descriptive alt text and a source caption; retain
its native dimensions when rendering and generating social-image sources.
This is an editorial exception, not a change to the default SVG cover standard.

For the inaugural service announcement, the author approved a logo-led cover
with "Introducing" and the service name. Embed the unchanged supplied Builder SVG
as a self-contained vector; only that logo retains its original colors and local
gradient/clip references. Surrounding artwork still uses the approved palette,
crop-safe region, and safety rules. This is not a general exception for other covers.

Social cards use build-generated, opaque 1200 x 630 PNG derivatives of the same
cover, center-cropped for wide previews. Keep the SVG source and on-page artwork
unchanged. Open Graph metadata includes the public PNG URL, type, dimensions
and description; it must not rely on a sharing service supporting SVG.
The default site card uses the supplied Builder PNG logo, contained on white
with padding rather than cropped. This does not change the header/footer logos.

## Surfaces

The homepage uses a compact engineering-journal layout: shared navigation carries
the Builder branding, without a second visible logo or product-name masthead.
A screen-reader-only page heading preserves orientation without a visible intro
block; the featured story leads directly below navigation with comfortable spacing.
"Browse articles" sits beside "Latest articles". The featured
story pairs a larger landscape illustration on the left with its title, summary,
author, and metadata on the right. Narrow screens stack the image before the
story details in the same DOM order; stories without artwork use a single text
column. Up to four recent articles use
one consistent text-first row layout with small right-hand thumbnails. Mobile
rows keep summaries and metadata full-width. There is no separate topic-browsing
section on the homepage; topics remain available through shared navigation and
article tags.

The Builder intro animation sits between the featured story and Latest articles.
It uses a still from the animation, native playback controls, and English captions.
The video, poster, and captions are hosted on Azure Front Door, not bundled with
the blog. The player uses anonymous CORS so its cross-origin captions can load.
The player does not autoplay or preload the video, and it stacks below the
introduction on narrow screens.

Homepage-specific styling is scoped under `.home-journal` in `home.css` and
inherits the shared light/dark tokens. This composition change does not alter
the shared navigation, article pages, archive, roadmap, or requests. The same
platform destination remains available as "Open Builder" in desktop/mobile
navigation and "Start building" in the footer. The homepage leads into reading,
not the platform portal; documentation remains in Resources.

Articles use a readable body column, a secondary table of contents, clear metadata,
and syntax-highlighted code on a white surface. Narrow screens move navigation out
of the reading column and keep horizontal code scrolling local to the code block.
The table of contents and its supporting note form one sticky sidebar, bounded
by the article column; they must never scroll over one another.

Article and featured-story bylines share the author's name, optional role, and
local circular photo or initials fallback. Optional social links have descriptive
accessible names; missing details never create empty or guessed links. Draft
preview is visibly labeled and noindex, without changing production visibility.

The archive uses readable rows and a focused search field. Topic buttons combine
with search and expose their selection through `aria-pressed` and URL state.
Article rows use a stretched native title link so their whole surface opens the
article, including keyboard focus and normal browser link actions. Topic and
discussion links remain independent click targets above that surface.

The header has a directly editable search box with a platform-specific keyboard
hint. Results drop beneath the box without a centered modal or backdrop.
Search local published articles and roadmap items with clear result-type labels.
Keep loading, retry, empty results, keyboard selection, outside-click dismissal,
and continuous typing focus explicit. Narrow screens retain the editable input.

The roadmap is one workflow board, with mobile stacked sections and permanent
item numbers for tracking. Availability is independent of workflow and uses labeled
neutral/violet/blue/sage tints, never color alone. Keep provisional planning
information visibly qualified. The Done column caps matching results at ten;
the full history links to the same feature panels and discussions.
Board/history feature links open a right-hand reading panel, full-screen on
mobile, with Close/Escape, focus restoration, preserved filters and board scroll,
and backdrop-click dismissal. Direct item query URLs open the relevant panel;
there are no separate feature pages or feature-page links. Without JavaScript,
render the same details beneath the board with per-feature GitHub discussion links.
Keep item numbers independent of sorting, status and completion date.
The favicon is an asymmetric open book with the original enlarged Builder mark
on the wider page; header/footer branding stays unaltered.
The footer's legal row pairs the locally stored official Microsoft wordmark
with Microsoft copyright and the build year; the Builder identity remains above it.
A single top rule separates the footer from the page; the last homepage article
has no trailing divider that would double that boundary.

## Interaction and content

Use native disclosure menus, visible keyboard focus, a skip link, and reduced-motion
support. Copy controls announce success or failure rather than silently claiming
success. Browsing and reading must remain available without JavaScript.

An unknown destination is a visible, non-clickable "Coming soon" item, never an
anchor to `#`. Demo writing is labeled and must not imply an actual release,
availability commitment, or real author. Keep imagery, fonts, and site scripts
local, except for the Front Door-hosted homepage intro assets described above.
The Giscus comments widget is another explicit exception:
external scripts/styles and a themed iframe load automatically on published
articles. Reading comments requires no sign-in; posting and reactions do.
Author-selected YouTube videos are another explicit exception: responsive,
titled, privacy-enhanced iframes with no autoplay and an always-visible external
watch link. Reading the article must not depend on the player loading.

Published articles place a comments section after the reading sign-off, within
the body column. Public-posting guidance, accessible loading status and failure retry,
and a GitHub link precede the widget. Reading and the no-JavaScript link remain
available if comments fail. Draft previews never load or link public comments.

Article view totals sit quietly below the reading metadata and use the existing
muted text token in both themes. Counts are approximate session/day-deduplicated
visits, not unique readers. A failed API shows "Views unavailable", without
blocking the article. Draft/local previews do not record; the database is accessed
only by the `/api` Node process, never by static/browser code.

## Responsive invariants

Feature requests use editorial rows, not roadmap columns. Titles and plain-text
problem excerpts lead; issue status and separate blog up/down totals remain
legible. In-page Upvote/Downvote buttons have visible selected states, `aria-pressed`,
44px targets, pending/disabled states and explicit success/failure announcements.
Clicking the selected vote removes it; opposite votes switch rather than add.
GitHub discussion links, open/closed filters, support
sorting, loading, empty, failure/retry and pagination states remain explicit.
The Requests navigation link is available in desktop and mobile menus. Blog
votes are explicitly separate from GitHub reactions. A failed voting service
does not hide request content; uncertain saves require reconciliation via Refresh
votes before another write, without optimistic counts or loss of keyboard focus.

No horizontal page overflow at narrow mobile sizes. Story images may crop
decoratively; article images retain descriptive alt text. Reading headings remain
well-separated from body text. Text contrast is at least 4.5:1 for normal text and
3:1 for large text, including highlighted code tokens.
