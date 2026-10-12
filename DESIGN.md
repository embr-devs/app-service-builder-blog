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

## Surfaces

A site-wide pale violet welcome banner sits directly below navigation, pairing
the fixed October 12, 2026 event date with "Welcome MVPs to the App Service Builder PGI!".
It wraps naturally on narrow screens and uses the existing light/dark tokens.
Below the welcome, an underlined private-preview signup link opens the supplied
Microsoft form in a new tab with an accessible new-tab notice.

The homepage has a compact product header and a product-first editorial masthead:
the supplied Builder symbol at a meaningful scale, the App Service Builder name,
a concise platform introduction and a primary "Browse articles" link.
The homepage leads into reading, not the platform portal. Documentation
remains in Resources, not the masthead. The same platform destination is available
as "Open Builder" in desktop/mobile navigation and "Start building" in the footer. It identifies
the publication without becoming a product-launch page. One dominant split illustrated
story follows immediately. Two medium stories and compact later stories
create varied emphasis. Topic navigation follows the editorial material.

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

## Interaction and content

Use native disclosure menus, visible keyboard focus, a skip link, and reduced-motion
support. Copy controls announce success or failure rather than silently claiming
success. Browsing and reading must remain available without JavaScript.

An unknown destination is a visible, non-clickable "Coming soon" item, never an
anchor to `#`. Demo writing is labeled and must not imply an actual release,
availability commitment, or real author. Keep imagery, fonts, and site scripts
local. The Giscus comments widget is the explicit exception:
external scripts/styles and a themed iframe load automatically on published
articles. Reading comments requires no sign-in; posting and reactions do.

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
