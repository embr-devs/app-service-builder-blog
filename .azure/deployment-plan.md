# Builder deployment plan

## November 28 podcast publication

Status: Validated.

The author approved the podcast draft, requested the original YouTube thumbnail,
and explicitly requested publication, PR merge, and live deployment. Publish
`get-started-with-builder-podcast` with its reviewed November 28 date; preserve
the featured announcement. Recipe: the existing Git-connected native Builder
deployment, not new infrastructure or an AZD/Bicep/Terraform deployment.

Target remains the existing `app-service-builder-blog` in West US 2,
subscription `3e993fae-f7aa-4df2-8712-5fd25b5ea26c`, resource group
`rg-azure-app-service-builder-blog`, exposed at
`https://builder.appservice.azure.com/blog/`. Merge the validated publication
through its PR and use the existing auto-deployment integration. Do not change
identity, database connections, RBAC, networking, or resource locks.

### Section 7: Validation proof

Checks completed November 29, 2026, approximately 03:44–03:46 UTC:

- `npm run check`: 100 files, zero errors, warnings, or hints.
- `npm test`: all 138 tests passed, including actual root/prefixed JPEG hero
  and social-image builds and the Markdown iframe/fallback pipeline.
- `SITE_URL=https://builder.appservice.azure.com BLOG_BASE_PATH=/blog/ npm run build`:
  22 pages, including the approved podcast route; five social PNG derivatives.
- `BLOG_BASE_PATH=/blog/ npm run verify:output`: 22 HTML pages, 1061 local
  references, all remaining drafts excluded.
- `builder manifest validate --json`: static and API plans have no diagnostics;
  `builder.yaml` is unchanged.
- Scoped `builder app show`: existing app is provisioned and running, with
  system-assigned identity and active version `ver_20261129_5408ccc7ed92`.
- Installed Edge rendered the article and played the embed from six seconds
  with captions; desktop/mobile light/dark sizing and external fallback checks
  passed. Intermittent blank headless-player captures are not playback evidence.
- No infrastructure or role-assignment code changes; static role verification
  requires no new grants. No provisioning, subscription-default change, database
  migration, or Azure configuration mutation is needed.

### Execution and acceptance

Wait for Blog validation on the final PR head, merge, and observe the existing
Builder deployment. Verify the public article, emitted thumbnail and social PNG,
homepage/archive/search inclusion, playback/fallback, and existing API health.
Do not claim publication until the public route serves the new article.

## November 17 PostgreSQL named connection

Status: Deployed and verified.

The user approved moving the API's PostgreSQL settings from manual variables to
Builder's Connections feature, so the dependency appears in Builder's
architecture view. The published Builder CLI has no `connections` command, so
the user approved the documented ARM contract instead.

- Baseline: active version `ver_20261117_7877326cecb2`.
- Deleted manual variables `PGHOST`, `PGDATABASE`, and `PGUSER` with
  `builder app version-config variables delete`. Builder rejects duplicate
  connection-output names.
- Saved connection `postgres` with an ETag-guarded ARM PATCH
  (`2026-09-01-preview`) to `properties.versionConfiguration.connections`:
  destination `asb-blog-pg-3e993fae`, `SystemAssigned` identity, host,
  database `blog`, and user `blog_counter_mi`, mapped to the same variable
  names.
- Deployed current configuration: `ver_20261118_163786edd278`,
  `dep_20261118_163786edd278`.
- Verified public and origin `/api/health` (200), article view reads, and
  feature-vote reads, with no runtime errors. API code, database roles/grants,
  firewall, `PG_AUTH_MODE`, `SITE_URL`, and `BLOG_BASE_PATH` are unchanged.
- No Key Vault exists or is used. Managed identity leaves no database secret to
  store.

## November 3 public blog path cutover

Status: Deployed and verified.

The user explicitly approved cutting over the existing production blog in West
US 2, subscription `3e993fae-f7aa-4df2-8712-5fd25b5ea26c`, resource group
`rg-azure-app-service-builder-blog`. Front Door has been deployed separately:
`/blog/assets/brand/app-service-builder.svg` returns SVG and `/blog/api/health`
returns healthy. No Portal infrastructure changes are included here.

Recipe: existing native Builder static/API deployment. Redeploy the exact active
source revision `0343aea31a820b9f24ab23b746d716d1d5c423d8`, not unpublished article
reorganization work. Set only `SITE_URL=https://builder.appservice.azure.com` and
`BLOG_BASE_PATH=/blog/`; preserve all database settings and system identity.
Temporarily hold the existing auto-deploy policy, then restore its original true
value after acceptance. No new resources, RBAC, network, DNS or database changes.

### Section 7: Validation proof

Checks completed November 3, 2026, approximately 16:39–16:42 UTC:

- Confirmed existing production resource, system principal, active deployment,
  source revision and root configuration with scoped Builder/ARM reads.
- Explicit target subscription and region confirmed by the user. The shared CLI
  default remains unchanged. Resource-group effective permissions include `*`
  with no exclusions.
- Exported the exact deployed revision into isolated session artifacts, without
  changing the user's main branch or including another session's pending work.
- `npm test`: 91 passing. `npm --prefix api test`: 16 passing, two isolated
  database tests skipped; path-stripping, queries and Origin checks pass.
- `SITE_URL=https://builder.appservice.azure.com BLOG_BASE_PATH=/blog/ npm run check`:
  no errors, warnings or hints.
- Same settings with `npm run build`, then `BLOG_BASE_PATH=/blog/ npm run verify:output`:
  18 pages, 847 local references, 45 roadmap items, preserved discussion keys.
- Native `build:api` staging succeeds with five published article IDs and
  production dependencies; its dependency audit reports zero vulnerabilities.
- Database configuration remains managed identity, `blog_counter_mi`, no
  `PGPASSWORD`. Baseline version is `ver_20261102_3d17660159c9`.
- Portal root and `/config.js` both return HTTP 200 before cutover. Public API
  feed works. No quota, template or role-assignment changes are applicable.

### Execution and rollback

Save only the approved URL settings and deploy the validated full commit using
the native Builder CLI. Verify public pages, assets, search, canonical URLs,
database health, reads and a reversible vote. Confirm Stage writes remain
rejected and non-blog Portal endpoints remain healthy. Restore auto-deployment.
Record nonsecret receipts in the session artifacts.

If acceptance fails, restore the previous root URL settings and activate retained
version `ver_20261102_3d17660159c9`; this restores direct-root browsing but leaves
the public prefix incomplete until a corrected cutover. Do not silently change
Front Door configuration or trust additional origins.

### Completed deployment and live acceptance

Native Builder operation completed successfully at 16:44 UTC November 3.
Active version: `ver_20261103_4668411699e8`; deployment:
`dep_20261103_4668411699e8`. Source revision is unchanged.

All 18 public HTML pages, 18 stylesheet/script/image resources, homepage variants
`/blog` and `/blog/`, and 50 search entries passed public checks. Canonical URLs
use the public origin and prefix; article discussion keys are preserved. API
health and view reads succeed. A unique temporary voter exercised insert,
idempotent repeat, switch and removal; removal restored the baseline totals.
Stage pages and health work, while Stage-Origin writes remain rejected. Portal
root and `/config.js` remain HTTP 200.

Installed Edge rendered the styled public homepage successfully using an
isolated temporary profile. The system principal and managed-identity database
settings are unchanged; no desired or active runtime `PGPASSWORD` is present.
The original auto-deploy policy is restored to true. Nonsecret acceptance and
configuration receipts are retained in the session artifacts. No source commit,
push, database migration or Portal infrastructure mutation was performed.

## October 28 system-assigned identity migration

Status: Deployed and verified.

The user approved proceeding with managed identity after the production rollout
confirmation in coreai/embr#1505. Prepare a system-assigned identity migration for
the existing Builder blog and retained PostgreSQL server. Preserve the current
data, narrow database privileges, verified TLS, resource locks, firewall settings,
and pending optional `/blog/` source changes. Do not treat the stale customer
guide as a rollout blocker.

### Scope and execution gates

- Inspect the current Builder identity, PostgreSQL authentication, supported
  runtime credential endpoint, and deployment workflow using read-only checks.
- Finalize the authentication change and safe validation/cutover sequence before
  making live identity, database permission, or runtime changes.
- Keep Key Vault, networking changes, public-path activation, and unrelated
  infrastructure out of scope. The user explicitly approved the full live
  migration, including commit, push and deployment of the pending blog-path
  preparation with root defaults retained.

### Proposed migration

- Reuse subscription Private Test Sub APP SERVICE BUILDER (JORDANSELIG),
  `3e993fae-f7aa-4df2-8712-5fd25b5ea26c`, tenant
  `72f988bf-86f1-41af-91ab-2d7cd011db47`, resource group
  `rg-azure-app-service-builder-blog`, and both existing West US 2 resources:
  Builder app `app-service-builder-blog` and PostgreSQL
  `asb-blog-pg-3e993fae`. Use explicit subscription arguments; the shared CLI
  currently defaults to a different subscription.
- Read-only inspection confirmed Builder identity `None`, PostgreSQL Entra
  authentication `Disabled`, password authentication `Enabled`, and both
  resources healthy. Do not replace either resource or alter network/locks.
- Add explicit database authentication modes. Preserve the current password
  mode for local tests and staged rollout; managed-identity mode uses only a
  system-assigned `ManagedIdentityCredential`, requests the PostgreSQL scope,
  and obtains a valid token for each new physical database connection. Preserve
  bounded timeouts, verified TLS, and all existing SQL/data operations. Identity
  failures must not fall back to passwords or developer credentials.
- Add authentication/renewal/failure tests, native package checks, and update
  the blog documentation. The pending `/blog/` work stays default-root; do not
  activate the Front Door route or change the public origin.
- For an approved live rollout, enable system-assigned identity using the native
  Builder ARM identity operation and reconcile its retained-artifact redeploy.
  Enable PostgreSQL Entra authentication alongside existing password auth,
  configure the signed-in user as this server's Entra administrator (explicitly
  approved by the user), and map the app principal to
  a restricted database login with the current runtime privileges. No app
  administrator role and no subscription-wide app grants.
- Publish source only if commit/push is explicitly authorized, including the
  already pending backward-compatible blog-path work. Keep auto-deployment
  controlled during configuration changes. Deploy the new code initially in
  password mode, then switch to managed identity and verify actual database
  health/read/write permissions and renewed physical connections.
- Remove the Builder database password only after successful live acceptance;
  retain a clearly bounded rollback path until then. Do not disable server-wide
  password authentication or revoke unrelated access as an implicit cleanup.
- Before any deployment, run azure-validate and record exact proof; deployment
  execution goes through azure-deploy. Source-only preparation stops before all
  Azure, commit, push, and deployment mutations.

### All validation checks pass

- [x] Azure CLI authentication and explicit target subscription/resource checks.
- [x] Existing `builder.yaml` build, API staging and root/prefix output checks.
- [x] Authentication failure/refresh tests and existing regression suites.
- [x] Static privilege review: app maps to the existing restricted SQL role;
  no Azure IAM data-plane assignment is required for PostgreSQL.
- [x] Scoped ARM permissions include the required update actions; inherited
  policy assignment enumeration returned no assignments at the target scope.
- [x] Baseline counts, public vote totals, active version, variable names,
  authentication modes, firewall rules and locks captured without secrets.
- [x] Bicep/template what-if, Docker build and new-resource quota checks are
  not applicable: native Builder deployment modifies only existing resources.

### Section 7: Validation proof

Source checks performed October 29, 2026 UTC:

- `npm run check`: zero errors, warnings or hints.
- `npm test`: 74 passing; `npm --prefix api test`: 16 passing, two isolated
  PostgreSQL integration tests skipped because no local database was supplied.
- The identity tests cover explicit modes, no credential fallback, malformed
  and near-expiry tokens, and actual SDK system-identity selection and expired
  token refresh against an isolated loopback identity endpoint.
- `npm --prefix api audit --omit=dev`: zero vulnerabilities. The API pins
  `@azure/identity@4.13.0` and overrides only MSAL's `uuid` to `11.1.1`;
  actual SDK token acquisition/refresh is covered by the identity test.
- Root and `/blog/` builds and `verify:output` each passed: 16 pages and 667
  local references. Root remains the deployment configuration.
- A fresh native API package includes the SDK and loads its identity adapter
  without requesting a real token or connecting to a database. It contains
  five published articles and 27 roadmap IDs.
- `git diff --check`: passed.
- No new compute/database resources or quota allocations are needed. No IaC,
  provider registration, network, lock or Front Door changes are proposed.
- Live preflight still confirms system identity `None`, the original active
  version and source, and the original root-hosted URL. Live permissions and
  identity deployment must be reconciled before database/runtime cutover.
- Read-only ARM effective permissions returned `actions: ["*"]` with no
  exclusions at the resource group. `az policy assignment list` with inherited
  scope matching returned no assignments. The baseline uses verified TLS;
  the migration helper uses system `curl` trust because the standalone Python
  installation lacks its local CA bundle, without disabling verification.

### Live setup before source publication

- Auto-deployment is temporarily held off for the controlled rollout.
- Builder reports system-assigned identity enabled in the expected tenant.
  The deployed region committed this identity save synchronously, with no
  linked redeployment returned or observed. Verify runtime identity through
  the upcoming source deployment rather than claiming the old runtime changed.
- PostgreSQL Entra authentication is enabled alongside passwords, and the
  explicitly approved signed-in user is configured as this server's Entra
  administrator. Both server operations completed successfully.
- `blog_counter_mi` maps to the app principal and inherits `blog_counter`.
  Live SQL verification confirms LOGIN, connection limit 12, no superuser,
  database-create, role-create, replication or `azure_pg_admin` membership.
- No firewall or resource-lock changes were needed. Public database health
  still succeeds in the original password configuration.
- Remote main advanced with release notes while preparation was in progress.
  The user explicitly approved integrating that commit, extending path
  compatibility to the new pages, and continuing this migration.
- Integrated release-note routes, internal Resources navigation and output
  verification with the shared base-path helpers. Post-integration
  `npm run check` and all 78 frontend tests pass. Root and `/blog/` output
  verification each now covers 18 pages and 747 local references.

### Completed deployment and live acceptance

Source revision `b0e975408c4286ebad50ebacd268fdc597b9299c` includes the
identity adapter, optional path support and integrated release notes.
Native Builder operations were polled to terminal success:

- Password-mode compatibility deployment:
  `ver_20261029_c97c02f5052d`.
- Managed-identity deployment, with the old password temporarily retained but
  unused by the adapter: `ver_20261029_0f2e2fcd711c`.
- Final deployment with no `PGPASSWORD` in desired or active runtime variables:
  `ver_20261029_7b2a8473ec39`, deployment
  `dep_20261029_7b2a8473ec39`.

The final runtime uses `PG_AUTH_MODE=managed-identity` and
`PGUSER=blog_counter_mi`. Database health and reads succeed without a password.
Live PostgreSQL activity confirms this login created fresh physical connections
across both identity deployments. Expired-token refresh was verified with the
real SDK under a simulated clock, not claimed as a wall-clock production test.

Acceptance preserved all five article totals and exercised actual vote insert,
idempotent repeat, switch and delete through the public API with a unique
temporary voter. Cleanup restored the original totals. All 18 public HTML pages
remain at the existing root-hosted origin with correct metadata. The 30 local
static HTML/JS/JSON outputs contain no database configuration or identity SDK.

Live SQL checks confirm the intended per-table read/write privileges, no
unexpected delete/update access, no schema creation or temporary-table
privileges, and no administrator membership. Azure IAM enumeration at the
database scope, including inherited assignments, returns none for the app.
One final read-only SQL inspection required a retry; the retry succeeded and
the public identity-backed health/acceptance checks succeeded.

Firewall rules, both CanNotDelete locks, PostgreSQL data and server password
authentication remain unchanged. No Key Vault, networking, quota, or public
Front Door changes were introduced. The optional `/blog/` route remains inactive.
Auto-deployment is held only through this documentation-only publication; the
normal policy is restored to its original `true` setting afterward.

## October 28 optional blog-path preparation

Status: Validated (source preparation only; not deployed).

The user approved backward-compatible source changes on October 28. The recipe
is the existing native Builder static/API package, not azd, Bicep, Terraform, or a
new infrastructure deployment. Keep the existing `builder.yaml` unchanged.

Prepare configurable hosting under `/blog/` without changing the currently
deployed root configuration. Coordinate the separate coreai/embr Front Door
changes in a child session. No deployment, runtime variable changes, Git commits,
or pushes are included in this preparation request. Preserve discussion keys,
database behavior, and existing root-hosted navigation.

### Approved implementation

- Add optional `BLOG_BASE_PATH`, default `/`, shared by Astro configuration,
  internal URL helpers, packaging verification, and frontend asset/API requests.
  Keep `SITE_URL` an origin so API Origin validation stays compatible.
- Use Astro's base for built bundles and explicitly prefix public-file assets,
  navigation, content links, search results, and browser fetches.
- Keep original unprefixed article/roadmap discussion keys independent of public
  URLs so existing GitHub threads and engagement counts survive cutover.
- Keep Builder's manifest mounts and backend endpoints at `/` and `/api`.
  Front Door will strip `/blog` upstream; the browser retains the public prefix.
  Preserve the provider's root health check. Do not trust forwarded headers for
  browser Origin authorization.
- Ensure staging/verification understands public prefixes while the physical
  artifact retains its existing root layout.
- Document root defaults and the future coordinated path/origin switch without
  changing current Azure variables or the live deployment.

### All validation checks pass

Run URL/config tests, existing frontend/API regressions, Astro checks, and builds
at both root and `/blog/`. Verify generated HTML, search, bundle/assets, packaging,
canonical/social URLs, and stable discussion identities. Exercise a local
path-stripping proxy with isolated backend behavior to check prefixed API paths
and origin handling without production writes. No Azure resource changes,
provisioning, or deployment occur during this preparation.

- [x] Validate base-path normalization, public URL shapes and stable discussion
  keys, Markdown/MDX transformations, search containment and prefixed fetches.
- [x] Run Astro type checks and frontend/API regressions without live databases.
- [x] Build and verify both root and `/blog/` output, including metadata/forms.
- [x] Stage both native Builder packages; compare published article/roadmap IDs.
- [x] Exercise the real API through a local path-stripping proxy with fake
  stores; verify queries, methods, bodies, Origin rejection and root health.
- [x] Exercise the prefixed site in installed Edge with an isolated in-memory
  API, including search, article counts, roadmap dialogs and voting.
- [x] Exercise the real Astro development voting proxy under `/blog/`.
- [x] Static role verification: not applicable. This source preparation creates
  no identities, role assignments, Azure resources, or database changes.
- [x] Azure CLI authentication, template validation/what-if and Azure Policy
  checks: not applicable to this source-only package change. Live preflight and
  edge verification remain required for a separately authorized cutover.

### Section 7: Validation proof

Source validation performed October 29, 2026 UTC (October 28 local):

- `npm run check`: no errors, warnings, or hints. Astro emits a non-fatal
  deprecation notice for its supported `markdown.rehypePlugins` configuration;
  no dependency upgrade was introduced for this path-only preparation.
- `npm test`: 74 passing frontend/content/configuration tests.
- `npm --prefix api test`: 12 passing, two isolated PostgreSQL integration tests
  skipped because no local test database was configured. No hosted database
  credentials or writes were used.
- `SITE_URL=https://builder.appservice.azure.com BLOG_BASE_PATH=/blog/ npm run
  build` and `BLOG_BASE_PATH=/blog/ npm run verify:output`: 16 pages, 667 local
  references, correct public metadata/search URLs, no drafts.
- Default-root build with the current Builder HTTPS origin and no
  `BLOG_BASE_PATH`, followed by `npm run verify:output`: the same 16 pages and
  667 local references; existing root behavior remains the default.
- `node scripts/stage-api.mjs` with separate fresh `DESTINATION_DIR` values and
  the matching base: root/prefixed packages retain the same physical layout,
  five published article IDs and 27 roadmap IDs. Both manifests are identical.
- Temporary Markdown and MDX probes were built through Astro, proving rendered
  Markdown links/images and literal JSX URLs use `/blog/`. Probes were removed
  and the standard root output rebuilt afterward.
- `api/tests/base-path.test.mjs` runs a real loopback proxy and the actual API
  with in-memory stores. It verifies query preservation, read/write semantics,
  strict public Origin checks (including rejection despite spoofed forwarded
  headers), and the unchanged `/api/health` endpoint.
- Installed Microsoft Edge through an isolated loopback path-stripping fixture:
  exact `/blog` returned 200 without redirect; search opened a prefixed article,
  canonical and stable comment term were correct, counts loaded, active and
  completed roadmap dialogs opened, prefixed feature votes saved/restored, and
  an out-of-base search entry was rejected with visible retry. No local asset or
  API response failures or page exceptions in the normal flow. Giscus network
  loads were blocked to avoid contacting real discussions; discussion identities
  were inspected in the generated DOM.
- The actual Astro dev server forwarded `/blog/api/feature-votes?issues=4,5` to
  `/api/feature-votes?issues=4,5` on an isolated loopback fixture. Astro removes
  its base before Vite proxy matching, so the existing unprefixed proxy key is
  deliberately retained. All owned fixture/dev servers were stopped.
- `git diff --check`: passed.

The coordinated `coreai/embr` session completed its source changes separately:
dedicated Front Door blog origin/group/route, `originPath: "/"`, exact `/blog`
and `/blog/*`, verified backend TLS/Host, `/api/health` probe, no blog caching,
and explicit disabled route/origin in both rings. That session reported Bicep
compilation and 30 artifact tests passing. Full gomplate rendering and live
Front Door execution were not performed. No commits, pushes, deployments,
runtime settings, DNS, permissions, or live portal routes changed.

## October 28 production-environment migration

Status: Deployed and verified.

The user approved replacing the staging Builder app with the same app name and
resource group, including downtime and temporary removal/restoration of the
resource-group delete lock. The site has no active users. Managed identity and
Key Vault work are explicitly deferred.

### Approved context and recipe

- Subscription: Private Test Sub APP SERVICE BUILDER (JORDANSELIG),
  `3e993fae-f7aa-4df2-8712-5fd25b5ea26c`.
- Resource group: `rg-azure-app-service-builder-blog`; app:
  `app-service-builder-blog`; replacement location: `westus2`, not
  `westus2stage`. Use native Builder CLI/ARM, not azd or replacement IaC.
- Deploy published main revision `dc60cf7e5657542f54075ed3a001a164ccce2080`.
  No new commit or push is authorized or needed.
- Preserve PostgreSQL `asb-blog-pg-3e993fae`, database `blog`, its credentials,
  data, firewall, and independent CanNotDelete lock. Preserve GitHub discussion
  and feature-request repository identities.

### Replacement sequence and acceptance

1. Validate source, manifest, production region/access, retrievable settings,
   production API reachability, and read-only database/API baseline.
2. Hold all five existing settings only in process memory; never print or save
   credentials. Temporarily remove only the group-level lock, delete only the
   staging Builder resource, wait for durable cleanup, and restore the group
   lock in a finally block. The independent database lock remains throughout.
3. Create the same app in West US 2. Transfer and compare the five settings
   securely, connect existing GitHub main, and keep auto-deploy off during setup.
4. Deploy the pinned revision. Set SITE_URL to the actual service-issued
   production HTTPS origin and rebuild before acceptance.
5. Verify the exact active revision, both components ready, live HTML/canonical
   URLs, API/database health, unchanged read-only counts/votes, and discussion
   mapping. Enable main auto-deploy only after these checks.
6. Confirm both delete locks are present, database/firewall unchanged, and update
   local deployment documentation. Do not commit or push without a new request.

### Provisioning and limitations

Microsoft.Web is Registered and advertises West US 2 for builderApps. Existing
subscription inventory contains one staging app; replacement results in one app,
with one static component and one compute component, no additional database.
Resource-group effective permissions are actions `*`, no exclusions.
The quota CLI query cannot return limits because Microsoft.Quota is not
registered. Do not register an unrelated provider merely for this move.
Builder quotas are policy-backed; published preview-free and preview-standard
app limits are 5 and 300 respectively. Current count is below either; actual
regional admission remains a provisioning/deployment gate, not a capacity
guarantee. Reference: https://builder.appservice.azure.com/docs/reference/limits/.
This is the production service environment for a development/test site, not a
production workload or SLA claim. No source, schema, runtime, or dependency
changes are planned.

### Section 7: Validation proof

Actual azure-validate checks completed October 28, 2026:

- Native Builder app/provider reads confirmed the staging identity and production
  West US 2 support; group effective permissions allow the approved replacement.
  `az policy assignment list` at the group including inherited scope returned [].
- HEAD and GitHub main both report the pinned full SHA above. `git status` shows
  only this deployment plan modified; application source and manifests unchanged.
- `npm run check`: zero errors, warnings, hints across 80 files.
- `node --test api/tests/views.test.mjs api/tests/voting.test.mjs`: 3 passed,
  2 isolated-database integration tests intentionally skipped; no production DB
  credentials supplied to tests and no live test writes.
- Hosted-origin `npm run build` and `npm run verify:output` pass: 16 HTML pages,
  639 local references, draft exclusion. `npm run build:api` additionally stages
  both static output and API, installs its locked dependencies, and emits all five
  published slugs. `git diff --check` passes.
- Secret-safe preflight retrieves and validates all five nonempty variable
  values without logging/persisting them. Existing API health, all five article
  counts, feature request identities and vote counts were captured using GETs.
- Production API is reachable. Its target-bound source-authorization action
  returns the expected app-not-found response because the replacement has not
  been created yet. Actual authorization is a post-create deployment gate.
- Group and independent database delete locks read back correctly. Database
  firewall remains the existing Azure-services rule. No new RBAC assignments,
  database changes, identity changes, or network changes are required.
- Native Builder source provisioning uses no Bicep/Terraform/azd/container
  template; those compilation/what-if checks do not apply. Quota API limitation
  and deployment-time admission gate are explicitly documented above.

Earlier release records below are historical and do not validate this migration.

### Deployment and acceptance receipt

Completed October 28, 2026 at 13:14 UTC using the approved native Builder flow.

- Staging Builder app durably deleted; same ARM resource ID recreated in
  `westus2`. The group-level lock was restored before creating the replacement.
  PostgreSQL's independent lock was never removed.
- All five existing variables were transferred and compared entirely in process
  memory. No credentials were printed, written to artifacts, or rotated.
  Production GitHub source connection reports Configured for the same repo/main.
- Bootstrap deployment `dep_20261028_fea14c0d22ea` succeeded. SITE_URL was then set
  to the actual production HTTPS origin and a second build/deployment completed.
- Accepted URL:
  https://app-service-builder-blog-69b004c7.app.westus2.builderapps.dev/
- Final deployment: `dep_20261028_bc85f6562fb9`; active version:
  `ver_20261028_bc85f6562fb9`; source revision:
  `dc60cf7e5657542f54075ed3a001a164ccce2080`. Operation Succeeded, both site and
  API components ready, and app runtime points to that exact version/deployment.
- Read-only API comparison matches the staging baseline exactly: article views
  3/1/1/0/0 across the five published articles; feature request 4 retains its
  zero upvotes and one downvote. API health is ok. No synthetic views/votes added.
- All 15 published HTML pages load and have production-origin canonical URLs,
  with no staging-origin references. Nine public JS/CSS/search assets load.
  Secret-safe scans find no actual database password or hostname in these public
  responses. Article discussion repository/category/path metadata is unchanged;
  its engagement API still reports one comment and one reaction.
- Invalid-body POST checks confirm the production Origin reaches normal payload
  validation (400), while the staging Origin is rejected (403), without DB writes.
- Auto-deploy enabled only after acceptance; readback confirms source main,
  autoDeploy true, and unchanged accepted active version.
- PostgreSQL remains Ready, version 16, same resource ID/hostname/West US 2
  location. Firewall remains only the existing `StagingAzureServices` 0.0.0.0
  exception. Both group `lock` and database `delete-lock` read CanNotDelete.
- README updated locally with the new URL and retained preview/security limits.
  No new Git commit or push was made.

## October 26 samples link and footer label release

The user requested linking Sample apps to
`https://builder.appservice.azure.com/docs/samples/`, committing to main, and
deploying. The user then requested removing the footer's "Original demo content"
label. Article demo badges and metadata remain unchanged.

### Recipe and scope

Use the existing native Builder GitHub-source auto-deployment on a push to main:
subscription `3e993fae-f7aa-4df2-8712-5fd25b5ea26c`, resource group
`rg-azure-app-service-builder-blog`, app `app-service-builder-blog`, location
`westus2stage`. No new resources, migrations, runtime variables, credentials,
permissions, or locks change. Preserve prior release records below.

### Section 7: Validation proof

Actual azure-validate checks completed October 26, 2026 at 16:02:31 UTC:

- Confirmed checkout is main and matches fetched origin/main before edits.
  The existing local October 13 acceptance record is preserved.
- The samples destination returns HTTPS 200 using curl's normal TLS validation.
- Explicit-target `builder app show` confirms the existing resource and region,
  GitHub repository `embr-devs/app-service-builder-blog`, reference main,
  autoDeploy true, and active version `ver_71f7aac373d6d685b3aa7882bd8927e3`.
- `npm run check`: zero diagnostics across 80 files.
- Targeted config/footer regression tests: all seven passed.
- Hosted-origin static build and output verification pass: 16 HTML pages,
  639 local references, and draft exclusion. Built HTML confirms both desktop
  and mobile Sample apps anchors, no footer demo label on homepage/archive/
  completed history/articles, and preserved article demo badges.
- `git diff --check` passes. The API, schema, deployment manifest, and dependency
  manifests are unchanged. Existing identity type None and restricted database
  credentials require no managed-identity role assignments or role changes.
  Bicep/Terraform/azd/provisioning/capacity checks do not apply to this source-only
  release using the already configured Builder deployment.

After pushing, verify the exact committed SHA becomes active with site/API ready,
the live samples link is present, the removed footer label is absent, and
`/api/health` remains healthy.

## October 13 homepage release

The user requested deployment and explicitly approved committing the pending
blog changes, pushing `main`, and deploying to the existing replacement blog.
The subscription migration and retirement records below remain historical.

### Release scope and recipe

- Deploy the approved image-led homepage, native whole-row article links, compact
  footer with one boundary rule, and smaller roadmap-panel close control.
- Include the pending design documentation, tests, and migration target updates.
- Existing target: subscription `3e993fae-f7aa-4df2-8712-5fd25b5ea26c`,
  group `rg-azure-app-service-builder-blog`, app `app-service-builder-blog`,
  location `westus2stage`. Preserve the existing West US 2 PostgreSQL database.
- Use the existing native Builder GitHub-source deployment recipe. Source is
  private `embr-devs/app-service-builder-blog`, repository ID `1412340797`,
  reference `main`, with `autoDeploy=true`. Push the validated commit and verify
  that the active version reports that exact full SHA. If automatic deployment
  fails to start, use native `builder app deploy --commit` for the same revision.
- Preserve runtime variables, database credentials and data, networking,
  external discussion identities, and both CanNotDelete locks. Do not provision
  resources, run database setup, change permissions, or remove locks.
- Acceptance requires the updated HTTPS homepage, working archive-row links,
  correct hosted canonical origin, healthy API, and functioning view counters.

### Validation gates

- [x] Verify the approved existing subscription, group, source, and runtime.
- [x] Pass Astro checks and frontend regression tests.
- [x] Build and stage both Builder components with the actual hosted SITE_URL.
- [x] Verify generated routes, local references, draft exclusion, and API staging.
- [x] Review role requirements and preserve existing identity/access configuration.
- [x] Commit and push the validated revision; observe Builder and GitHub validation.
- [x] Verify the exact active revision and live HTTPS site/API behavior.

### Section 7: Homepage release validation proof

Actual checks October 13, 2026; final artifact validation at 21:13:20 UTC:

- Azure MCP subscription listing and explicit `az account show --subscription`
  confirm the approved subscription is Enabled. The CLI default still names
  Demo Three, so every Builder/Azure command specifies the replacement ID.
- `az group show` reports eastus2 and Succeeded. `az lock list` confirms the group
  and database CanNotDelete locks remain present.
- `builder app show` confirms the exact replacement resource ID, westus2stage,
  Succeeded state, configured GitHub source/main reference, and auto-deploy.
  The existing runtime is `ver_a2435a6bbe14e28eaa14b4d7fc70f695`;
  live `/api/health` returns `{"status":"ok"}` before release.
- Local and fetched `origin/main` match before the release commit; repository
  privacy is confirmed. Reviewed pending changes introduce no runtime secrets.
- `npm run check` at 21:05 UTC: zero diagnostics across 80 files.
- `npm test`: all 66 frontend/content/configuration tests passed.
- With the actual live `SITE_URL`, `npm run build:builder` and
  `npm run build:api` succeed with separate fresh absolute session destinations.
  Static output verification passes 16 HTML pages, 639 local references, and
  draft exclusion. The API package stages five published article slugs and
  locked PostgreSQL dependencies successfully.
- Desktop/mobile browser checks confirm image-left/text-right composition,
  stacked mobile ordering, no overflow/broken images, keyboard and whole-row
  navigation, independent topic links, and a single footer boundary.
- `git diff --check` and the homepage layout detector pass.
- Static/live role review: Builder identity type is None; the unchanged API uses
  existing restricted PostgreSQL credentials. No Azure managed-identity data
  roles are required or changed. No Bicep, Terraform, azd, Docker, provisioning,
  capacity increase, or database migration applies to this source-only release.

### Homepage release execution and live acceptance

- Committed and pushed `61fcdc91c2102845880c2d43ab4b03c955d704ca` to `main`.
  Local HEAD and the remote main ref match. GitHub Blog validation run
  `38469063073` completed successfully, including the isolated PostgreSQL tests.
- Builder automatically started building that exact revision after the push.
  No manual deployment fallback was needed. Active version
  `ver_71f7aac373d6d685b3aa7882bd8927e3` and deployment
  `adp_71f7aac373d6d685b3aa7882bd8927e3` were confirmed active at
  21:17:37 UTC; both site and API components report ready.
- Live URL:
  https://app-service-builder-blog-69b004c7.app.westus2.staging.builderapps.dev/
  HTTPS homepage, index, archive, article, and roadmap requests succeed.
  The homepage renders "The blog", image-left/story-right composition, and no
  removed topic-browsing section. Its canonical is the existing file-route
  convention on the correct new origin (`/index.html`).
- Live browser inspection confirms no overflow, whole-row hit targets resolving
  to the article, a single footer boundary, and visible enabled view counters.
  `/api/health` returns `{"status":"ok"}`; the existing manifest article count
  remains nonzero (two views at verification), without a database reset.
- HTTP verification used curl's normal certificate validation. This machine's
  standalone Python HTTPS client lacks a trusted issuer; verification did not
  disable TLS checks. An initial root-canonical assertion was corrected to match
  the repository's established explicit-HTML route convention, without changing
  the deployed metadata.
- No resource, credential, access, managed identity, database, or lock changes
  were performed. Nonsecret runtime and HTTP receipts are saved in the session
  release artifacts. This post-release acceptance update remains local to avoid
  triggering a second, documentation-only automatic deployment.

## October 13 parallel subscription migration

The user approved parallel provisioning with fresh counts and votes, followed
by enabling new-app auto-deploy and disabling old-app auto-deploy.
Provisioning is completed and verified. The user subsequently approved deleting
the entire old resource group after replacement verification, and requested a
delete lock on the new group. Approved retirement is completed and verified.
Previous release records and validation proofs below are historical and do not
validate this migration.

### Context and scope

- Source subscription: Demo Three, 7e574780-0f87-42e8-af8c-5e8cb7d3540a.
- Source resource group: rg-azure-app-service-builder-blog.
- Read-only source inventory: Microsoft.Web/builderApps app-service-builder-blog
  in westus2stage and PostgreSQL flexible server asb-blog-pg-0444ff3f in westus2.
- Confirmed destination from the user's screenshot:
  3e993fae-f7aa-4df2-8712-5fd25b5ea26c, resource group
  rg-azure-app-service-builder-blog. User confirmed this subscription.
  Standard browser Azure CLI sign-in succeeded October 13; destination is
  Enabled and resource group is Succeeded in eastus2. Device-code sign-in was
  denied by Conditional Access; no access policies were changed.
- User confirmed current regions: Builder westus2stage and PostgreSQL westus2.
  The user does not require historical view counts and explicitly approved a
  fresh database with empty counts and votes.
- Microsoft.Web is Registered and advertises westus2stage builderApps.
  Microsoft.DBforPostgreSQL is NotRegistered; registration is required.
  Destination PostgreSQL SKU listing includes Standard_B1ms (1 vCore / 2 GiB).
  Both resource providers' quota APIs returned BadRequest; do not interpret
  this as unlimited capacity. Resource Graph found zero Builder apps or
  PostgreSQL servers in this subscription. Provisioning remains a capacity gate.
- Preserve uncommitted footer and roadmap styling changes; no commit or push
  authorized by this migration request.

### Recipe and architecture

Use the existing native Builder staging CLI/REST recipe and PostgreSQL ARM
provisioning pattern, not azd or a different hosting product. Source is the
existing private repository embr-devs/app-service-builder-blog, main revision
069af79ff8063f152e99b96e4a56375ccfe5378e. No source changes or push are required.

New resources in the confirmed destination group:
- Builder app app-service-builder-blog in westus2stage, same static and API
  components and configuration.
- PostgreSQL asb-blog-pg-3e993fae in westus2, version 16, Standard_B1ms,
  32 GiB Premium_LRS, seven-day backups, no HA, matching the current dev/test
  configuration. Fresh blog database and least-privilege blog_counter role.

Generate new database credentials, send only in memory/stdin, and store only
the runtime password in Builder settings. Do not print secrets or read/reset
the old database credentials. Preserve the current schema and runtime grants.
Match the current Azure-services firewall rule on the new server; add only a
temporary single-IP setup rule and remove it before accepting the replacement.
Apply a delete lock to new resources after setup cleanup. No existing locks,
firewall rules, credentials, source, or runtime configuration may be changed.

Giscus discussions and the public feature-request repository remain on GitHub;
they are external dependencies, not resources to relocate. Preserve their
repository IDs and stable discussion paths. New SITE_URL must use the actual
service-issued HTTPS origin, not a guessed hostname or the old origin.
If the service does not allocate an origin until first deployment, use the
existing origin only to bootstrap API startup, then replace it with the distinct
service-issued replacement origin and redeploy before acceptance. This bootstrap
deployment is not the ready replacement and must not be adopted by readers.

Keep new auto-deploy off until the initial replacement is verified, then
configure main-push automation with explicit confirmation. Old auto-deploy
stays unchanged unless separately authorized.

### Proposed gates

1. Confirm destination and inspect access, existing resources, provider support,
   regions, database configuration, and external integrations without secrets.
2. Finalize and obtain approval for the parallel deployment and data-copy plan,
   including duplicate hosting costs and the database write/cutover strategy.
3. Prepare and validate the new target before executing deployment.
4. Create an independent fresh database and Builder app; preserve schema,
   runtime behavior and source integration, with counts/votes initially empty
   if approved. Duplicate hosting/database costs apply while both exist.
5. Verify HTTPS site/API readiness, empty tables and least-privilege access,
   comments, links, build-origin configuration, and deployment automation.
6. Obtain approval to adopt the new URL and deployment target. Historical
   counter synchronization is unnecessary if the fresh database is approved.
   Keep the old environment available for rollback; counters on the old and new
   URLs are independent and do not merge.
7. Delete nothing until separately requested after the replacement is accepted.

### Section 7: Migration validation proof

Actual azure-validate checks October 13, 2026, approximately 16:06-16:10 local:
- Azure CLI 2.87.0, standard browser authentication succeeded, explicit destination
  subscription Enabled, existing group Succeeded; effective group actions `*`
  and no notActions. Builder staging list succeeded for this subscription.
- Applicable Azure Policy assignment list returned no assignments.
- Destination ARM and Builder inventories empty, including PostgreSQL servers.
  No resource-name conflicts found. Source delete-lock remains CanNotDelete.
- Provider and SKU reads: Microsoft.Web Registered, builderApps in westus2stage,
  PostgreSQL Standard_B1ms available in westus2. PostgreSQL registration is an
  approved deployment prerequisite. Quota APIs do not expose these providers;
  actual provisioning capacity remains a service-enforced execution gate, not
  a claim of unlimited quota.
- `npm run check`: zero diagnostics across 80 files. `npm test`: 63 passed.
- Hosted-origin Astro build succeeded. Initial API staging correctly refused
  missing DESTINATION_DIR; reran `scripts/stage-api.mjs` with an absolute
  session-owned destination: static/API package and locked dependencies succeeded.
- `npm run verify:output`: 16 HTML pages, 645 references, draft exclusion passed.
  `git diff --check` passed.
- Published main SHA 069af79ff8063f152e99b96e4a56375ccfe5378e matches local HEAD.
  Blog validation CI for this exact SHA succeeded, including PostgreSQL tests.
  Deploy this published SHA, not the uncommitted local styling.
- Migration-only helpers in session artifacts passed Python compilation and
  Node syntax checking. Guards prohibit mutation outside the new subscription,
  refuse existing database/settings overwrite, require TLS certificate/hostname
  verification, check empty tables and restricted SQL role, and verify temporary
  firewall cleanup. Credentials are never printed or persisted locally.
- Native existing-project CLI/REST recipe: Bicep/what-if, azd environment,
  Terraform, Docker and Azure RBAC role assignments are not applicable. No
  hosting-product conversion or application authentication change is proposed.

All applicable pre-deployment validation checks passed. Provisioning, new-origin
rebuild, HTTPS/API checks and new access-rule cleanup must still pass before
marking the replacement ready. Cutover and old-resource deletion remain gated.

### October 13 execution and replacement acceptance evidence

- PostgreSQL provider registered; replacement Builder app and source connection
  created successfully. No existing app or database was moved or deleted.
- New PostgreSQL server is Ready in westus2: version 16, Standard_B1ms,
  32 GiB, seven-day backups. All four tables were verified empty and the runtime
  role lacks schema creation and server-administration privileges.
- Initial accepted PostgreSQL create was temporarily invisible to the first GET.
  Reconciled the actual Provisioning resource rather than recreating it. User
  approved resetting only the unretained new-server setup password. Bounded
  setup-access propagation retry completed initialization successfully.
- New runtime credentials stored only in Builder; old credentials never read or
  reset. TemporaryMigrationSetup removal independently verified; the only
  remaining firewall rule is StagingAzureServices (0.0.0.0 exception). New
  PostgreSQL CanNotDelete lock applied after temporary access was removed.
- Bootstrap deployment succeeded, allocated the distinct new service URL.
  Configured SITE_URL with that origin and redeployed before verification:
  https://app-service-builder-blog-69b004c7.app.westus2.staging.builderapps.dev/
- Active ready version ver_a2435a6bbe14e28eaa14b4d7fc70f695 and deployment
  adp_a2435a6bbe14e28eaa14b4d7fc70f695; exact source SHA
  069af79ff8063f152e99b96e4a56375ccfe5378e, both site/api components ready.
- HTTPS health returns ok. Homepage, archive, roadmap, completed history,
  requests and article render with the new canonical origin and no old-domain
  references. All five article counters initially zero; requests, voting,
  article engagement and roadmap engagement endpoints return successfully.
- Browser verified no overflow/broken images on homepage, correct canonical,
  article view recording (one new preview visit), and the existing Giscus
  repository with unchanged stable article discussion key on the new origin.
- User explicitly selected enabling new-app automatic deployment and disabling
  it on the old app. Both settings were applied and read back. Old runtime
  remains ver_f2991acf7ebc51b87567d31c46fa768d; old health was verified ok.
  No push was made to test a new webhook event; policy readback is confirmed,
  not an assertion of a new successful push-triggered deployment.
- README and provisioning target constants updated locally for the new
  subscription/server. No commits or pushes authorized or performed. Existing
  local footer and roadmap-close changes remain untouched and uncommitted.
- Old environment is retained for user review and rollback. Its counters remain
  independent; deleting it requires a separate explicit user request.

### Approved old-environment retirement

The user subsequently requested deleting the old resources, then explicitly
requested the entire old resource group and a delete lock on the new group.
Separate ask_user confirmations covered removal of the old delete lock and
permanent deletion of the old group, with its exact Demo Three subscription ID.
Inventory immediately before deletion contained only the old Builder app and
PostgreSQL server, not unrelated resources.

- Removed only the old group's delete-lock.
- Created and read back CanNotDelete delete-lock on the new resource group.
  The new PostgreSQL server's existing delete lock remains as well.
- Native `builder app delete` in Demo Three reported completed durable cleanup.
- `az group delete` used explicit source subscription and group; completed
  successfully. `az group exists` returned false for the old group.
- New API remains healthy. Origin tests reject the old origin with HTTP 403;
  the new origin reaches input validation (HTTP 400 for an intentionally invalid
  empty payload), without creating a synthetic view.
- New app auto-deploy remains enabled; old source connection/runtime was removed
  with the old app. Old historical counters were discarded as approved.
- No repository commit or push performed. New-target documentation and
  provisioning constants remain local alongside the earlier styling edits.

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
