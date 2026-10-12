# Builder deployment plan

Status: Validated — October 12 completed-work view release

## October 12 completed-work view release

The user approved deploying the compact chronological completed-work list,
explicit All items / Completed work navigation, and whole-row feature panel
interaction to the same existing staging app and subscription below. No roadmap
scope, status, availability, database, credentials, permissions, infrastructure,
or source configuration changes. Existing read-only discussion links remain
separate click targets.

Application implementation: 9bab29b. Integrated deployed main baseline:
9457cec, including deployed roadmap revision 96d322ca1495686e6299bbeccabd19b04c69f345.

### Section 7: Completed-work validation proof (azure-validate)

Actual checks completed October 12, 2026, approximately 14:01 local time:
- `npm run check`: zero errors, warnings, or hints across 80 files.
- `npm test`: all 63 regression tests passed on the integrated release tree.
- Hosted-origin `npm run build:api`: static site, API, locked client dependencies,
  and published route manifests staged successfully.
- `npm run verify:output`: 16 HTML pages, 645 local references, draft exclusion.
- `git diff --check`: passed; application delta against main is only the list,
  navigation, whole-row interaction, related filtering copy, tests, and documentation.
- Browser verified desktop and narrow mobile light/dark layouts without overflow;
  all nine completions, numeric search, availability filtering, clear/reset, and
  two-way view navigation work. Whole-row whitespace and keyboard activation open
  the feature panel; Escape preserves filters and restores focus. Discussion links
  remain independently clickable and open directly at comments.
- Azure MCP confirms Demo Three Subscription is Enabled and default. Native target
  read confirms westus2stage, Succeeded provisioning, source reference main, and
  automatic deployment enabled. Previous deployment remains succeeded and active:
  adp_6d25dbb280ca02bc426e28a71fc0f49a.
- Native existing-app source update; no azd, Bicep, Terraform, provisioning,
  migrations, or new RBAC assignments apply.

### Completed-work execution and verification gates

Require successful Blog validation CI for the exact new PR head before merging.
Merge through a new PR because the previous roadmap PR is already merged.
Observe the resulting main-push automatic deployment; do not request a duplicate.
Verify its exact merged source revision, ready components, live nine-row history,
explicit All items navigation, whole-row panel activation, and API health.
Preserve all runtime configuration and the other existing app.

## October 12 roadmap release

The user approved merging the reviewed roadmap through a pull request after CI
passes and deploying to the existing Demo Three Subscription
(7e574780-0f87-42e8-af8c-5e8cb7d3540a), resource group
rg-azure-app-service-builder-blog, Builder location westus2stage.
All 27 items have confirmed scope, work status, and availability. No database,
credentials, permissions, source configuration, or infrastructure changes.

Current main was merged into the review branch to preserve the newer cover
guidance, release-notes resource placeholder, and removal of the event banner.
Roadmap implementation commit: 07f38f1. Integrated application tree:
179bab2c71d26cf1132d645fd015664ce9fabca7.

### Section 7: Roadmap validation proof (azure-validate)

Actual checks completed October 12, 2026, approximately 13:41 local time:
- `npm run check`: zero errors, warnings, or hints across 78 files.
- `npm test`: all 61 regression tests passed after integration with current main.
- Hosted-origin `npm run build:api`: static and API artifacts staged successfully,
  including locked PostgreSQL client dependencies and published route manifests.
- `npm run verify:output`: 16 HTML pages, 642 local references, draft exclusion.
- Reviewed data: nine Done, fifteen In progress, three Backlog; fourteen Private
  preview, thirteen Not yet available; every item explicitly nonprovisional.
- Generated roadmap, completed history, and search contain no provisional notice
  or availability suffix. Permanent feature numbers and discussion IDs retained.
- `git diff --check`: passed. Scope against main is only roadmap data, page
  notice gating, directly related tests/documentation, and this release record.
- Azure MCP confirms Demo Three is enabled/default. Explicit target read confirms
  the existing app location, GitHub repository/main source, Configured source
  integration, Succeeded provisioning, and automatic deployment enabled.
- Active runtime before this release:
  ver_dc1019ece2393dc8889d476194b4b8ce /
  adp_dc1019ece2393dc8889d476194b4b8ce.
- Applicable target policy assignment read returned no assignments.
- Native existing-app update: azd, Bicep, Terraform, container provisioning, and
  static/live verification of new RBAC assignments are not applicable. Existing
  runtime variable names and configuration are preserved.

### Execution and verification gates

Require successful Blog validation CI for the exact PR head before merging.
That CI includes real PostgreSQL 16 API transactions/permissions and both Builder
packages. Merge only the reviewed head into main. Main has automatic deployment
enabled; inspect its resulting deployment before requesting any explicit deploy
to avoid duplicate execution. If automatic deployment does not start, use the
installed Builder CLI to deploy the exact merged full commit SHA.

Verify the deployed version's source revision and readiness, live HTTPS roadmap
and completed history, exact reviewed state counts, absence of provisional
messaging, and API health. Do not change source policy, variables, infrastructure,
or the preserved Vite app.

## Previous release record

October 11 footer revision: 3f93254bd9cb76d7ee21e571459c419b9416a1ec

Footer deployment succeeded: active version ver_c659047c4c2724e9bd6b35bba0f6ea8f,
deployment adp_c659047c4c2724e9bd6b35bba0f6ea8f. Exact source revision confirmed;
site and API ready. Preserved Vite runtime unchanged and two-app inventory verified.
Live HTTPS checks confirmed API health ok, copyright 2026 Microsoft, local Microsoft
PNG, all three approved footer destinations, and safe new-tab feature submission.
Preview canvas refreshed to the live staging homepage.

October 12: built and locally linked Builder CLI from enterprise coreai/embr
main revision 2b0e180d9263def8fd8f4ac0ac38d81c8791d9eb, isolated under session
files/builder-cli-source/src/Embr.Builder.Cli. Configured the existing staging
ARM origin and enabled source.autoDeploy through builder app auto-deploy.
Independent app show confirms true on source main, preserved variables and
unchanged active version ver_c659047c4c2724e9bd6b35bba0f6ea8f.
No push or deployment performed; MVP banner remains local. Actual push-triggered
execution has not yet been tested; saved policy alone does not prove deployment.

## Footer release: Section 7 validation proof

User approved deploying Microsoft copyright/logo, approved public GitHub,
Privacy Statement and general Terms of Use links, and new-tab request submission.
Same previously confirmed Demo Three staging app and native REST recipe.
No schema, credential, firewall, Azure roles, source configuration or infrastructure
changes. The existing deployment and source integration remain ready/Configured.

October 11 actual proof: npm test 56 passed; Astro check zero diagnostics;
hosted-origin build:api packaged static/API output; verify:output 16 pages,
606 references and draft exclusion passed; git diff --check passed.
Browser verified local Microsoft asset loaded, copyright displayed, footer
links correct, desktop/mobile fit, and preserved Builder brand.
Pinned pushed revision 3f93254bd9cb76d7ee21e571459c419b9416a1ec passed CI
38184169009, including PostgreSQL16 integration and both Builder packages.
Explicit subscription read confirms Demo Three Enabled. All applicable
validation and predeployment gates pass; no provisioning/RBAC/azd steps apply.

## October 11 release

User approved pushing all current blog changes and deploying to the existing
Demo Three staging target, including the additive feature-voting migration.
Scope: anonymous voting and public feature-request feed; product-first homepage;
confirmed Builder/docs navigation; retained article views, comments and roadmap.
No assistant or Clarity integration. No new resources or production migration.

User separately approved resetting only the unretained database admin password,
temporarily allowing the current developer IP, and briefly removing/restoring
the existing delete-lock to remove that temporary rule. Runtime credentials and
StagingAzureServices must remain unchanged. Secrets stay in memory/stdin.

### Section 7: October 11 validation proof (azure-validate)

Actual checks completed October 11, 2026:
- `npm test`: 54 passed.
- Real PostgreSQL API suite on owned isolated `blog_api_test`: 13 passed, no skips,
  including persistent/idempotent/concurrent voting and least-privilege checks.
- `npm run check`: no errors, warnings or hints.
- Hosted-origin `npm run build:api`: static and API packaging succeeded;
  `npm run verify:output`: 16 pages, 590 local references, draft exclusion passed.
- Browser: desktop/mobile homepage actions align and platform links use the supplied
  URL; request submission reaches GitHub; real anonymous votes persist, switch,
  remove and reconcile failures; blocked storage and cross-tab updates verified.
- Exact demo issue #2 closed and both feature labels removed; absent from the board.
- `git diff --check`: passed. Azure MCP confirms Demo Three enabled/default.
- Live target source remains private blog repo/main, source Configured,
  existing runtime ready. PostgreSQL 16 is Ready; only StagingAzureServices exists,
  and delete-lock is CanNotDelete. Target policy read returned no assignments.
- Native existing-app REST recipe: no azd/Bicep/Terraform/container provisioning
  or Azure role assignments applicable.
- Exact pushed revision 88a62b83d313e60ea437aa1dfaa8b18218737152 passed GitHub
  CI 38176553716, including PostgreSQL 16 transaction/permission tests and
  both Builder artifacts. All applicable validation checks passed.
- Execution gate: apply the approved additive schema migration and confirm
  temporary-access cleanup before requesting deployment of the updated API.

### Final reading-first follow-up and execution gate

User removed the homepage portal CTA; Browse articles is the sole primary action.
Revision a59286d7f0280c7dec2f3e5f4701118f51d632fa is pushed. Targeted homepage
tests, Astro check, hosted-origin build and output verification passed. GitHub
CI 38177194689 passed for this exact revision, including the complete API and
packaging suites. Repository source is clean; only these local notes are untracked.

Hosted migration succeeded after isolating a native macOS DNS-resolution failure:
direct DNS resolution with certificate verification against the original PostgreSQL
hostname established an authenticated TLS connection. Committed schema applied,
blog_counter voting privileges granted and restricted-role read verified.
Existing article view total remains 6. TemporaryVotingMigration was removed,
StagingAzureServices preserved, and original CanNotDelete lock restored.
Runtime credentials were not changed. All pre-deployment gates now pass.

### October 11 deployed and verified

Revision a59286d7f0280c7dec2f3e5f4701118f51d632fa is active at ready version
ver_fd869b5d9f04d7002c4014955f22d60d and deployment
adp_fd869b5d9f04d7002c4014955f22d60d. Both static site and web API are ready.
Inventory remains exactly the blog and preserved Vite; preserved runtime unchanged.
Deployment receipt is retained in the session's builder-blog-deploy-receipt.json.

Live health returns ok; feature feed is genuinely empty, with demo #2 absent.
Database vote reads return actual zero counts, and a write to removed demo #2
is rejected with 404. Browser verifies product-name homepage, one Browse articles
CTA, Open Builder navigation, no Clarity script, no mobile/desktop overflow,
and no page errors. No eligible feature issue exists, so successful live votes
were not fabricated; real write/switch/remove tests passed locally and in CI.

## New requested change

Final full-card click follow-up revision
b39f00ae889935ed102b40d53c558c718baeaca9. Same approved target/recipe and no
infrastructure changes. Only CSS and directly related documentation changed.
Section 7 follow-up proof: eleven targeted roadmap/engagement tests passed;
hosted build/output verification 15 pages/538 references passed; git diff --check
passed. Actual browser padding/summary/keyboard clicks open the correct panel,
while discussion links stay separate targets. Hosted mock confirms all 27
comment/reaction counters load through read-only roadmap-engagement GET calls.
Roadmap view tracking remains absent. GitHub CI 38083591458 passed for exact
revision b39f00ae889935ed102b40d53c558c718baeaca9, including type/content checks,
all regression tests, real PostgreSQL16 integration and both Builder artifacts.
All applicable validation/predeployment gates passed for the existing approved
target; deploy only this pinned revision.

Prior numbered-panel deployment af7dc5c succeeded, active ready
ver_5a2439ee7a1152fb007f0eb590ef5691 /
adp_5a2439ee7a1152fb007f0eb590ef5691; site/API ready and preserved Vite unchanged.

October 10 panel/search follow-up at revision
af7dc5c89458a68e6f02eba776ec8df7182d664a: roadmap details open in a right-hand
drawer, header search accepts inline typing with an anchored dropdown, and
clicking the dimmed backdrop dismisses the drawer. Discussion keys, filtering,
counts and database configuration remain unchanged.
User-directed follow-up removes separate feature pages and their toolbar link.
Canonical URLs now open the board's item panel, with no-JavaScript details on the
same board. Permanent item numbers #1-#27 are stored in content, visible in cards,
panels, search and history, with uniqueness checks including drafts.
Native Builder app-update recipe; no infrastructure, RBAC, credentials,
networking, source integration or preserved Vite mutations.

### Section 7: Panel/search validation proof (azure-validate)

Actual checks completed October 10, 2026:
- npm run check: zero diagnostics. npm test: 47 passed, including dynamic Giscus
  cleanup regression. API suite: six passed; isolated PostgreSQL integration is
  delegated to the mandatory final GitHub CI gate.
- Hosted-origin npm run build and verify:output: 15 pages, 538 local references,
  draft exclusion passed. git diff --check passed.
- Actual built-output browser: desktop right drawer 660px, mobile full width;
  strict Giscus term, one iframe while open, zero after closing. Filter state,
  focus, Escape, Close, Back/Forward and item deep links work.
- Backdrop click closes and restores focus/filter state; clicks inside and
  inside-to-outside drags leave the drawer open.
- Header typing, arrow selection while input retains focus, Enter, Escape,
  outside dismissal, keyboard shortcut, retry after HTTP503 and empty results
  verified. Roadmap results on the board open the same drawer. No-JavaScript
  feature links and archive search form retain normal page navigation.
- Widths 1440/1024/820/390/320 fit without horizontal overflow. No page errors.
  No public comment/reaction posted.
- Azure MCP subscription read confirms approved Demo Three Subscription enabled.
  Target policy assignment read returns no assignments. Existing target and
  preserved Vite verified by previous deployment inspect; no role/IaC changes.
- GitHub CI 38083195432 passed for exact revision
  af7dc5c89458a68e6f02eba776ec8df7182d664a, including PostgreSQL16 transactions,
  least privilege, both Builder artifacts, route allowlists and draft exclusions.
  All applicable validation gates passed; deploy only this pinned revision.

Final follow-up proof: actual build:api stages all 27 unique published roadmap
identities from canonical search entries; completed is excluded. Output contains
only completed.html in the roadmap directory, no feature pages. Number schema,
duplicates including drafts and stable sorting covered by tests. Browser verified
#21 on card/panel/search, direct panel reload, homepage search navigation, retained
numeric filter after backdrop dismissal and 390px viewport fit. JavaScript-disabled
direct link exposes the same #21 content and specific GitHub discussion link.
No page errors, no public feedback submitted.

Previous simplification deployed successfully at c07b2ec, version/deployment
ver_a3b829a4de2d1ddefa9e53b652278871 /
adp_a3b829a4de2d1ddefa9e53b652278871. Both components ready and preserved Vite
unchanged. Prior deployment process completed before any new helper pin change.

October 10 follow-up: user removed Approved and Under review workflow states.
All eight affected unstarted items moved to Backlog; board now Backlog,
In progress, Done. Availability, permanent URLs, discussions and API unchanged.
Section 7 follow-up proof: npm run check zero diagnostics; six targeted roadmap
tests passed, including rejection of removed workflow values; actual build and
verify:output passed (42 pages/1032 references); git diff --check passed.
Pinned pushed revision c07b2ec8aabd03c29c9cfeddad26fcd99c3b3107.
Existing native REST staging target and no-infrastructure-change recipe retained.
CI remains the final predeployment packaging/integration gate.

October 10 approved combined update: 27-item provisional roadmap with independent
workflow/availability states, permanent per-feature Giscus pages, ten recent
matching Done items and full completed history; homepage read-only counts;
120000ms engagement cache; local article/roadmap search dialog; selected enlarged
full-logo book favicon. User approved implementation and deployment to the
existing staging blog. No new resources, schema changes, credentials, roles,
firewall rules, or preserved-app changes are needed.

### Section 7: Combined-update validation proof (azure-validate)

Actual commands/checks completed October 10, 2026:
- `npm run check`: zero errors, warnings, or hints.
- `npm test`: 45 passed, including roadmap schema/date guards, completion sorting,
  filter-before-cap and full history behavior, homepage coverage, separate
  read-only discussion endpoints, draft exclusions, and existing article behavior.
- `node --test api/tests/*.test.mjs`: six passed, PostgreSQL integration skipped
  locally because no isolated database was started. GitHub CI must pass the
  PostgreSQL16 transaction/least-privilege integration before deployment.
- Actual `SITE_URL=<existing staging origin> DESTINATION_DIR=<session-owned
  roadmap-api-output> npm run build:api`: successful static and compute staging.
- `npm run verify:output -- <output>/dist`: 42 HTML pages, 1032 local references,
  and draft exclusion passed. Runtime manifests have exactly 5 article slugs and
  27 roadmap slugs, excluding reserved completed history; static search has 32
  public entries. Administrative database files remain excluded.
- Browser checks on actual packaged output: homepage/roadmap at 1440/820/390/320,
  light/dark, long count values, no horizontal overflow. All count requests GET;
  filtering issues no extra count requests. Search contains both result types,
  ArrowDown moves to results, Escape returns focus. Search failure/retry recovers;
  counter failure displays unavailable rather than zeros. No-JavaScript board
  shows all 27 items; navigation remains available. Strict feature term and
  noindex verified. No public comments/reactions were posted during validation.
- `git diff --check`: passed.
- Explicit subscription read: Demo Three enabled; existing native REST target
  westus2stage, correct GitHub repository/main source integration, and retained
  PostgreSQL variable names verified without reading/logging values.
- Applicable Azure Policy query at target resource group returned no assignments.
- Bicep/what-if, azd environment, provisioning and role assignment steps are not
  applicable: native Builder app-update recipe with no infrastructure mutations.

GitHub CI 38051818015 passed for exact pushed revision
2605e0566a73b512186323b41a9e94a70d5ab2d1, including real PostgreSQL16
transactions/least-privilege integration and both Builder artifacts. Static
output scan confirms no database configuration/private-key material; runtime
excludes administrative setup/schema. Validation and pre-deployment gates passed.
Deploy only this pinned revision via existing native REST app-update recipe.

### Combined-update deployment and live verification

Revision 2605e0566a73b512186323b41a9e94a70d5ab2d1 deployed successfully.
Active version ver_f5e43bf86aa4820d12c92717f680409f and deployment
adp_f5e43bf86aa4820d12c92717f680409f verified; site and API both ready.
Source revision matches the pinned commit. Inventory still contains exactly
the blog and preserved Vite app; preserved runtime unchanged.

Live homepage displays all five sets of views/comments/reactions, including
one comment and one reaction on the existing featured article. Exactly ten
homepage GET count requests, no POSTs. All 27 roadmap card counts loaded without
unavailable states; filtering produced no extra requests. Article view totals
were unchanged before/after browsing the homepage and roadmap.

Live search resolves Custom domains to its permanent roadmap detail URL.
That page loads Giscus with strict /roadmap/custom-domains.html identity and
provisional/noindex guidance. No public comment/reaction was submitted.
Board, completed history, search index, SVG/16px/32px favicon and health routes
return 200. Roadmap POST405, reserved history count404, roadmap view404 and
runtime manifest404 guards confirmed. Live 1280/390/320px layouts fit the viewport
in dark theme; no page errors. Existing article/archive tests and CI passed.

Follow-up: add top-level comment totals and all article-discussion reactions to
the archive. User selected all reactions combined, not thumbs-up-only. Counts
exclude replies and reactions on comments, with descriptive tooltips and article
comment links. Read-only /api/engagement/<slug> calls existing public Giscus
endpoint with strict matching, fixed shared repo/category, published allowlist,
4s upstream timeout, 128KiB body bound, five-minute per-replica cache and
30s failure cooldown; no credentials, thread creation or new permissions.
Only a confirmed Discussion not found yields zero; failures surface unavailable.
Client limits concurrent discussion reads to two.
October 10 validation: npm run check zero diagnostics; npm test 38 passed;
API tests five passed, one DB integration skipped locally (CI runs PostgreSQL16);
actual build:api and output verification 13 pages/309 references passed.
Real Giscus reads qualified all five published slugs, including one existing
comment and confirmed missing threads. No infrastructure or database changes.
Existing native REST target, restricted role and approved network scope unchanged.

Engagement counts deployed at 0120aa412d84708937fe612103f19e328c8427e4,
active ready version/deployment ver_6912df74ea032f85eda74bf8e7ef52d9 /
adp_6912df74ea032f85eda74bf8e7ef52d9. CI 38019042296 passed including real
PostgreSQL16 integration. Live archive displayed one comment on a-small-manifest
and zero reactions; other missing threads displayed zero comments/reactions.
Exactly ten GET calls (five views, five engagement) and no POSTs; search/filtering
issued no extra calls and view totals remained unchanged. Mobile390/desktop1280,
light/dark layouts had no overflow. Links target article comments-heading.
Unknown slug404, engagement POST405, runtime/config paths404, DB health200.
Active revision and both ready components verified; preserved Vite unchanged.

Follow-up: show read-only view totals on /posts.html cards, without recording
list browsing, searching, or filtering as article visits. Shared ArticleViews
supports multiple counters and an explicit read-only mode; other listing pages
remain unchanged. No infrastructure, credentials, networking, or API changes.
October 10, 2026 validation: npm run check zero diagnostics, npm test 35 passed,
actual build:builder succeeded, verify:output 13 pages/299 references/draft
exclusion passed, git diff --check passed. Existing approved native REST target
and database role/network configuration remain applicable.

Archive follow-up deployed at bf15099c6eb8e6dda07bbe5f771d69aafd979e7d,
active ready version/deployment ver_f0e7e5253608a6213dff2786bf52b487 /
adp_f0e7e5253608a6213dff2786bf52b487. A transient non-JSON polling response
was reconciled by polling the same operation, not issuing another deployment.
CI run 38018105522 passed. Live browser verified all five card totals,
exactly five GET requests and no POSTs; search/topic filtering issued no extra
counter requests and database totals were unchanged before/after. Mobile 390px
and desktop 1280px layouts had no overflow. Active source revision and both
components ready confirmed; preserved Vite app unchanged.

Implement a view-count API alongside the existing static Builder blog and
provision Azure PostgreSQL in the existing approved resource group. Use
restricted password authentication for staging, with secrets confined to
server-side sensitive configuration, and an authentication boundary that can
later adopt managed identity.

### Finalized API plan

- Scope: staging/low traffic, existing Demo Three Subscription and
  rg-azure-app-service-builder-blog. Existing Builder location stays westus2stage.
- Recipe: native Builder REST for the existing app, Azure CLI/ARM for PostgreSQL;
  no azd or replacement hosting service.
- Provision one PostgreSQL Flexible Server named asb-blog-pg-0444ff3f in westus2,
  PostgreSQL 16, Standard_B1ms (1 vCore/2 GiB), 32 GiB storage, 7-day backups,
  no HA or geo-redundant backup. Database blog, restricted blog_counter role.
- User explicitly approved staging Azure-services firewall rule, which permits
  connection attempts from any Azure subscription. No all-internet rule.
  A temporary single developer-IP rule is needed for initial schema/user setup
  and will be removed after successful setup.
- Password credentials generated securely; use password authentication only for
  staging, verified TLS, no secrets committed or published. Builder variables
  are shared with builds/runtime (there is no secret toggle); isolate backend
  reads and scan public artifacts for accidental leakage.
- Node web component /api, health /api/health; retain static / and Giscus.
- Public read count plus POST view recording for published slugs only.
- Count once per article/session within a UTC day using a browser-generated
  session identifier, hashed before database storage. It is not unique people.
  Daily totals retained; dedup identifiers removed after a short retention window.
- Atomic transaction couples dedup insert, total increment, and daily increment.
  Bounded input, deadlines, pool size, per-replica request limiting and concurrency
  controls. No raw IP retention/logging, tracking cookies, or geolocation.
- Display approximate total near article metadata. Failures show count unavailable
  rather than zero; article/comments remain usable. Drafts and local browsing do
  not auto-record. Provide local API/db testing without counting production.
- Local isolated PostgreSQL tests cover real transactions/concurrency and the
  restricted runtime role. CI adds PostgreSQL service and compute packaging.
- Validate -> deploy -> verify actual Builder database connectivity, counters,
  retries, direct routes, theme/mobile display, secret exclusion, and restart
  persistence. Preserve the separate Vite app unchanged.

### Capacity and qualification evidence

- `az quota list` for Microsoft.DBforPostgreSQL/westus2 returns BadRequest:
  this provider's quota is not exposed by that API, not unlimited capacity.
- Explicit-subscription PostgreSQL inventory: zero existing servers in westus2,
  zero in target group; planned regional total one server.
- `az postgres flexible-server list-skus` confirms Standard_B1ms in westus2,
  1 vCore, zones 1/2/3; actual allocation is qualified at deployment admission.
- Official PostgreSQL limits document B1ms default 35 user connections.
  Runtime pool capped at 3 per replica; do not enable unlimited replica scaling.
- Existing Builder total two apps; adding a component creates no additional app.
- Current documented Builder networking exposes neither stable outbound IP nor
  customer VNet routing. Approved Azure-services rule addresses staging reachability;
  actual runtime PostgreSQL TCP/TLS connectivity is still an execution gate.

### Files and execution

Create api/ backend, SQL migration, database auth boundary, compute staging helper,
article-count component/client, regression/integration tests, provisioning script,
and related README/PRODUCT/DESIGN/workflow updates. Modify builder.yaml to add the
web component. No database passwords in manifests, docs, receipts, or logs.

User approved this complete staging plan including subscription/location and
network scope. Application/schema/packaging/CI implementation is complete.

Preparation checks: zero Astro diagnostics, 34 frontend/native tests passed,
3 API tests passed against isolated loopback PostgreSQL, including concurrent
idempotence and atomic increments, rollback, retention, and restricted permissions.
Both actual Builder build commands succeeded; static verifier checked 13 pages,
299 references, and draft exclusion. Compute manifest has exactly 5 published slugs.
Admin files are excluded from compute; a credential sentinel present in the build
environment is absent from public and compute artifacts. Syntax-check passed for
the credential-safe, create-only database provisioning script.

### View API validation proof (azure-validate)

On October 10, 2026, actual validation commands completed:
- `npm run check`: zero errors/warnings/hints.
- `npm test`: 34 passed.
- `PGHOST=127.0.0.1 PGPORT=55439 PGDATABASE=blog_api_test
  PGUSER=blog_test_admin npm test --prefix api`: 3 passed, none skipped.
- Both manifest build commands with distinct session DESTINATION_DIR values:
  succeeded. Static output verified at 13 pages/299 references; compute allowlist
  exactly five published articles; setup/schema files excluded from runtime image.
- Secret-sentinel scan of actual outputs: no matches.
- `python3 -m py_compile infra/provision-postgres.py` and `git diff --check`: passed.
- Explicit Azure subscription read: Demo Three enabled. Refreshed applicable
  policy query: no assignments returned. PostgreSQL provider is Registered and
  supports chosen 2024-08-01 API.
- Bicep/what-if not applicable: approved recipe uses create-only native resource
  REST, not templates. Runtime image build and database network access are actual
  execution gates, not claimed preflight successes. Restricted database role was
  exercised in local PostgreSQL, including forbidden schema/create/delete actions.

### Deployment reconciliation

PostgreSQL reached Ready, schema and restricted role verified over TLS, and four
PG variables saved in Builder while preserving SITE_URL. Its initial resource
visibility was delayed; the recovery script now follows async operations and
refuses recovery after variables are configured.

RG CanNotDelete lock blocked temporary-rule deletion. User approved briefly
removing exactly delete-lock, deleting TemporarySchemaSetup, and restoring the
same CanNotDelete lock. Cleanup succeeded; only StagingAzureServices remains.

First hybrid build failed ValidationFailed before API build logging. Source
contract inspection confirms generic compute forbids scalar output. Manifest
corrected to omit web output and start node api/server.mjs from DESTINATION_DIR.
Static blog remained on the prior active version throughout.
azure-validate reran `npm run check` (zero diagnostics) and `npm test` (34 passed)
after the manifest fix and added an executable compute-contract regression.
Existing compute output was already staged at DESTINATION_DIR/api. Revision
6563f3ee3905e8617cdad637f1af09fe81754d21 is pushed for the next deployment.

### Successful hybrid deployment and live verification

Revision 6563f3ee3905e8617cdad637f1af09fe81754d21 deployed successfully.
Active ready version ver_9f69ccb39b86a8336b9bf37e59ceb7c8 has both site and
api components ready. Retained-version redeployment changed the deployment to
adp_a64afbfdd3faa37364d6e46ed274c029; counts and same-session dedup survived.
CI run 38017467315 passed; corrected compute output packaging also passed locally.

Hosted /api/health returned 200 with status ok, qualifying actual Builder-to-
PostgreSQL TLS/password connectivity. Six concurrent duplicate POSTs counted
once, a different session incremented once, repeated sessions did not increment,
unknown slugs returned 404, wrong origin 403, invalid session 400. Browser
counter displayed 1 view, stayed 1 after reload, and fit a 390px mobile viewport
without overflow in dark theme. Automatic Giscus iframe remained present.

Final inventory contains exactly blog and preserved Vite app; the Vite runtime
is unchanged. Only approved StagingAzureServices firewall rule remains, and
delete-lock is restored to CanNotDelete. No additional firewall/identity grants.
Endpoint: https://app-service-builder-blog-0444ff3f.app.westus2.staging.builderapps.dev/

## Target

- Subscription: Demo Three Subscription
  (7e574780-0f87-42e8-af8c-5e8cb7d3540a), verified enabled.
- Resource group: rg-azure-app-service-builder-blog.
- Resource group metadata location: eastus2.
- Builder app location: westus2stage, matching the existing working Builder apps.
- New app name: app-service-builder-blog.
- Application: the existing static Astro blog.
- Source: private embr-devs/app-service-builder-blog repository, main branch.
- Repository ID: 1412340797.
- Latest source revision: cde05ec0f2ce78df26d0cd4892d1cdf33bdfa7a8, committed and
  pushed to GitHub main after adding article comments. Reconfirm this revision
  before resuming deployment.
- Deployment contract: existing builder.yaml; do not replace with azd, Bicep,
  Terraform, or a conventional App Service deployment.

## Verified deployment connection

The supported resource contract is Microsoft.Web/builderApps. The public ARM
endpoint rejected read-only app-list requests with
InvalidResourceType for all documented versions: 2026-09-01-preview,
2026-08-01-preview, and 2026-07-01-preview. Microsoft.Web provider discovery
also returned no builderApps resource type, but generic Azure inventory found
the existing apps.

The working Stage connection was recovered from prior deployment evidence and
confirmed with live authenticated reads of docs-static-html-1006-50dff3 and
docs-vite-static-1006-50dff3 in jordan-embr-workspace. Both have configured
GitHub sources and active versions.

- ARM origin: https://brazilus.management.azure.com
- ARM API version: 2026-09-01-preview
- Token audience: https://management.azure.com/
- Qualified Stage Data Plane: https://api.westus2.staging.builderapps.dev
- Location: westus2stage
- Target group app collection: verified empty.

This deployment is development/test only; it does not establish production
availability. The preserved Vite app and platform settings will remain unchanged.

The installed embr executable is the legacy Embr Global API CLI, not the
documented builder CLI. It must not be used to deploy outside the selected
Azure subscription/resource group. The builder executable is not installed;
the docs say an approved installer and connection settings come from the
preview owner.

## Recipe and execution

User approved this exact Stage location and scoped create/connect/deploy plan.

Use Azure CLI authenticated REST requests against the verified Stage ARM
connection. Do not generate unrelated infrastructure, install the legacy CLI,
change the Azure default subscription, or modify the source manifest.

1. Obtain approval for the location and scoped create/connect/deploy plan.
2. Validate the existing project, packaging, and committed source with
   azure-validate. Treat remote Node.js 22.12+ compatibility as a deployment
   qualification check, not a previously proven property.
3. Hand execution to azure-deploy.
4. Create only the named Builder app in the requested subscription/group.
5. Authorize only the blog repository through Builder's supported target-bound
   source flow using existing GitHub account authorization, with credentials
   held in memory and never written to files or logs. Verify source state is
   Configured before deployment. If installation access is missing, stop and
   request authorization rather than changing installation permissions.
6. Configure the non-secret SITE_URL variable when the service supplies the
   actual app origin.
7. Request explicit deployment of the pinned revision and follow the returned
   operation URL, respecting Retry-After, until a terminal outcome.
8. Inspect actual build/deployment logs on failure; verify serving traffic
   separately from successful resource creation and build acceptance.

The original create was rejected before resource creation. The user subsequently
approved deletion of 12 specifically named old Builder apps. Cleanup completed
and verified their absence, leaving only docs-vite-static-1006-50dff3. Its active
version, deployment, and URL are unchanged, and its HTTPS endpoint returns 200.
No resource groups, GitHub repositories, or non-Builder resources were deleted.

## Capacity qualification

One Builder app with one static output is planned; no web process, database,
VM, or identity is requested. Azure inventory found 14 existing Builder apps
in this subscription during the original attempt. Approved cleanup now leaves
one app in the subscription. A scoped
`az quota list` for Microsoft.Web/westus2stage returned BadRequest:
"Quota is currently unavailable in this location for this resource."
This is not unlimited capacity. Preview app admission must be confirmed by
the actual create/build/deploy outcomes; no quota increases or provider
registration changes are authorized.

## Deployment attempt

The Stage ARM PUT to create app-service-builder-blog returned HTTP 409:

- Code: AppCountLimitExceeded.
- Subscription policy: preview-free, revision 1.
- Limit name: AppsPerSubscription.
- Current count: 14.
- Allowed count: 5.
- Required action: DeleteBuilderAppOrChangePolicy.

The blog resource was not created. No GitHub source connection, variable
change, build, or deployment was requested. Existing apps remain unchanged.
The internal Builder policy limit is separate from the unsupported Azure
Quota API query above. Continue only after an authorized policy-entitlement
change or explicitly approved cleanup brings admission within the limit.

## All validation checks pass

- [x] Azure CLI installation and explicit-subscription authentication.
- [x] Live Stage resource reads and empty target collection.
- [x] Azure Policy assignment review for the requested group.
- [x] Bicep compilation, template validation, and what-if: not applicable to the
  approved native Builder REST lifecycle; no infrastructure templates exist
  or are needed. Do not substitute a different hosting service.
- [x] Docker build and static RBAC review: not applicable; this is a static
  output with no container image or role assignments.
- [x] Project type/content checks and native tests.
- [x] Actual builder.yaml build command with isolated DESTINATION_DIR.
- [x] Generated HTML/assets/links and production draft exclusion.
- [x] Exact private repository and pushed revision verified.

## 7. Validation Proof

Validation executed on October 9, 2026:

- `az version`: Azure CLI 2.87.0.
- `az account show --subscription 7e574780-0f87-42e8-af8c-5e8cb7d3540a`:
  confirmed Demo Three Subscription and tenant
  72f988bf-86f1-41af-91ab-2d7cd011db47.
- Stage ARM GETs of two existing static apps succeeded with configured sources
  and active versions; GET of the target group collection returned `[]`.
- `az policy assignment list --scope
  /subscriptions/7e574780-0f87-42e8-af8c-5e8cb7d3540a/resourceGroups/rg-azure-app-service-builder-blog
  --disable-scope-strict-match`: no applicable assignments returned.
- Initial GitHub repository read confirmed private visibility, numeric ID, and
  main; local/GitHub revision 5a23ce8315c8b9e6e3ed838443e021618c0c51ff matched
  during the original deployment preflight.
- `npm run check`: zero errors, warnings, or hints.
- `npm test`: 24 passed, zero failed.
- `BLOG_PREVIEW_DRAFTS=1 DESTINATION_DIR=<isolated-session-output>
  npm run build:builder`: successful Astro build and Builder staging.
- `npm run verify:output -- <isolated-session-output>/dist`: 13 HTML pages,
  299 local references, no unpublished draft or GitHub source content.
- Stage Data Plane GET of the existing Vite static app's active version:
  ready static component on nodejs platform version 24. This satisfies the
  blog's supported major-version range; the actual Astro cloud build remains
  an execution check.

No Bicep, Terraform, Docker image, or RBAC assignment was generated, so their
compilation/what-if checks are explicitly inapplicable, not claimed successes.
The unsupported preview quota query is recorded above, not treated as unlimited
capacity. Native Builder admission and actual source installation access will
be checked during execution.

This validation is not proof of a live blog deployment.

## Comments update while deployment is paused

Created public embr-devs/app-service-builder-blog-comments with Discussions.
The user approved Giscus installation for only that repository and confirmed
installation. The source repository remains private.

Revision cde05ec0f2ce78df26d0cd4892d1cdf33bdfa7a8 adds on-request article comments,
light/dark synchronization, explicit failure recovery, and no-JavaScript GitHub
links. Draft previews omit comments. Local checks returned zero diagnostics,
30 passing tests, and successful Builder packaging with 13 pages/299 local
references and draft exclusion.

The live Giscus widget showed GitHub sign-in, comments, and reactions at desktop
and 390/320px mobile widths. Its rendered text followed the theme; a simulated
network failure and retry recovered. No test comment or discussion was posted.
GitHub validation run: 37993554334.

The user has explicitly resumed deployment after approved cleanup.

## Resumed validation proof

azure-validate completed actual checks on 2026-10-10T01:40:19Z:

- `npm run check`: zero errors, warnings, or hints.
- `npm test`: 30 passed, zero failed.
- `BLOG_PREVIEW_DRAFTS=1 DESTINATION_DIR=<session>/files/builder-resume-validation
  npm run build:builder`: successful build and isolated static staging.
- `npm run verify:output -- <session>/files/builder-resume-validation/dist`:
  13 HTML pages, 299 local references, production drafts excluded.
- Local HEAD and GitHub main both equal
  cde05ec0f2ce78df26d0cd4892d1cdf33bdfa7a8; no tracked changes.
- Explicit-subscription Azure CLI authentication confirms Demo Three is enabled.
- Live target resource group read confirms rg-azure-app-service-builder-blog,
  metadata location eastus2; approved Builder location remains westus2stage.
- Azure MCP group inventory succeeded; refreshed scoped policy query returned
  no applicable assignments.
- Cleanup receipt verifies all 12 approved deletions and exactly one remaining
  Builder app, with unchanged preserved runtime. Preserved HTTPS endpoint: 200.
- Template, Docker, and RBAC checks remain inapplicable to native static Builder
  hosting; no unrelated infrastructure was generated.

Cleanup evidence is retained in the session artifact
`files/builder-cleanup-receipt.json`. Remote build and source authorization remain
execution checks, not claimed preflight successes.

## Verification

After deployment, verify the returned HTTPS endpoint, direct .html article/topic
routes, assets, archive interactions, theme switching, and draft exclusion.

## Completed deployment

Native Stage Builder deployment completed on October 10, 2026.

- Source integration: Configured, private embr-devs/app-service-builder-blog,
  main, source root. Exact revision:
  cde05ec0f2ce78df26d0cd4892d1cdf33bdfa7a8.
- Resource: app-service-builder-blog in the approved subscription and group,
  location westus2stage. Provisioning succeeded with no app-count error.
- Initial deployment supplied the actual origin. SITE_URL was then configured
  through Builder's supported variables API and the same source revision rebuilt.
- Final active version: ver_d39a6c0f9dd306cb47ab52c37564337a, ready.
- Final active deployment: adp_d39a6c0f9dd306cb47ab52c37564337a.
- HTTPS URL:
  https://app-service-builder-blog-0444ff3f.app.westus2.staging.builderapps.dev/
- Live homepage, direct article/topic routes, and referenced assets return 200.
  Browser crawl checked 18 distinct resources without failures.
- Canonical URLs use the actual hosted origin. Unpublished example returns 404.
- Archive search narrowed to one matching article; Engineering topic to two.
- Light/dark toggle and persisted theme work; article has no overflow at 390px.
- Giscus made no external requests before activation. Hosted article then showed
  reactions, comment editor, and GitHub sign-in. No comment, reaction, or public
  discussion was submitted. Discussion-not-found is expected before first use.
- Final subscription inventory contains exactly the blog and the preserved Vite
  app. Preserved Vite version, deployment, and URL remain unchanged.
- No roles, identities, databases, containers, or unrelated resources created.

Sanitized operation/resource receipt is retained in the session artifact
`files/builder-blog-deploy-receipt.json`; isolated validation output was removed.

## Automatic comments update validation

User requested removing the unnecessary comment-loading interaction. Comments
now load automatically on published articles; only posting/reactions need sign-in.
Existing retry, theme synchronization, GitHub fallback, and draft exclusion remain.

azure-validate completed on October 10, 2026:
`npm run check` returned zero diagnostics; `npm test` passed all 30 tests;
`DESTINATION_DIR=<session>/files/builder-auto-comments-validation npm run build:builder`
succeeded, and output verification checked 13 pages/299 references/draft exclusion.
Revision 59ea83110cd0b9161af348d2db3b7ec3352a3bc4 is committed and pushed.
The target is the existing approved Builder app; no infrastructure, identity,
source authorization, location, or permission change is requested.

Update deployed successfully: active version
ver_74b6f6c90a46406ba69351d4e1be32ae, active deployment
adp_74b6f6c90a46406ba69351d4e1be32ae. Data Plane confirms ready at the exact
revision above. Hosted browser loaded the widget automatically with no button,
displaying an existing comment while signed out and offering GitHub sign-in only
for participation. No comment or reaction was submitted by this agent.
Final two-app inventory and preserved Vite runtime remain unchanged.
