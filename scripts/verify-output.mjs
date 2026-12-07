import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { resolve, relative, sep, isAbsolute, basename, dirname } from "node:path";
import { normalizeBasePath, withBasePath, withoutBasePath } from "../src/lib/base-path.mjs";
import { isExternalLink } from "../src/lib/external-links.mjs";

const root = resolve(process.argv[2] ?? "dist");
const base = normalizeBasePath(process.env.BLOG_BASE_PATH);
const walk = async (directory) => {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else files.push(path);
  }
  return files;
};
const files = await walk(root);
assert.ok(!files.some((file) => relative(root, file).split(sep).includes(".github")),
  "Repository skills and GitHub configuration must not be published.");
const htmlFiles = files.filter((file) => file.endsWith(".html"));
assert.ok(htmlFiles.length > 0, "The output must contain generated HTML pages.");
assert.ok(files.includes(resolve(root, "index.html")), "The homepage is missing.");
const removedDemoSlugs = [
  "a-small-manifest", "a-better-local-loop", "build-is-not-deploy",
  "static-does-not-mean-simple", "links-that-are-not-ready", "unpublished-example",
];
const draftSlugs = [];
for (const path of await walk(resolve("src/content/posts"))) {
  if (!/\.mdx?$/.test(path)) continue;
  const source = await readFile(path, "utf8");
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
  assert.ok(frontmatter, `Missing article frontmatter: ${path}`);
  if (/^draft:\s*true\s*$/m.test(frontmatter)) draftSlugs.push(basename(dirname(path)));
}
const excludedSlugs = [...removedDemoSlugs, ...draftSlugs];
for (const slug of excludedSlugs) {
  assert.ok(!files.includes(resolve(root, `posts/${slug}.html`)), `An excluded article was published: ${slug}`);
}

const releaseIndex = await readFile(resolve(root, "release-notes.html"), "utf8");
const releaseSlug = "2026-10-28-zip-deployment-and-portal-updates";
const releasePath = `/release-notes/${releaseSlug}.html`;
assert.ok(releaseIndex.includes(`href="${withBasePath(releasePath, base)}"`), "Release index must link to this week's release note.");
const releaseHtml = await readFile(resolve(root, `.${releasePath}`), "utf8");
for (const html of [releaseIndex, releaseHtml]) {
  assert.doesNotMatch(html, /noindex|msft\.ghe\.com|coreai\/embr|\b\d{2}\.\d{2}\.\d{4}\.\d\b|\b[a-f0-9]{40}\b/,
    "Release output must not contain demo metadata or private deployment evidence.");
  assert.match(html, /Private preview|Private Preview/, "Release output must retain actual availability.");
  const releaseLink = `href="${withBasePath("/release-notes.html", base)}"`;
  assert.ok(html.includes(releaseLink), "Resources must expose the release section.");
  for (const [anchor] of html.matchAll(/<a\b[^>]*>/g)) {
    if (anchor.includes(releaseLink)) assert.doesNotMatch(anchor, /target="_blank"/,
      "Internal resource navigation must stay in the same tab.");
  }
  const visibleText = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ");
  assert.doesNotMatch(visibleText, /\bdraft\b|awaiting approval|not published|unpublished|pull request/i,
    "Public release notes must not show editorial process banners.");
}
assert.match(releaseHtml, /development and test/);
assert.match(releaseHtml, /not an announcement of/);
assert.match(releaseHtml, /ZIP source deployment is not available through the Portal/);
assert.match(releaseHtml, /compatible Builder CLI/);
assert.match(releaseHtml, /Danger zone/);
assert.match(releaseHtml, /pending until cleanup succeeds/);
assert.doesNotMatch(releaseHtml, /scale.to.zero|HTTP autoscal|deploy-zip-source/);
for (const path of ["index.html", "posts.html", "topics.html", "search-index.json"]) {
  assert.ok(!(await readFile(resolve(root, path), "utf8")).includes(releaseSlug),
    `Release notes leaked into article discovery: ${path}`);
}

let references = 0;
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  assert.ok(!html.includes('class="draft-preview-notice"'), `Draft preview mode leaked into ${file}`);
  assert.ok(!html.includes("This draft must never appear"), `Draft content leaked into ${file}`);
  assert.doesNotMatch(html, /article-demo-notice|class="demo-label"|original demo articles|Demo editorial team/i,
    `Demo content leaked into ${file}`);
  for (const slug of excludedSlugs) {
    assert.ok(!html.includes(withBasePath(`/posts/${slug}.html`, base)),
      `An excluded article leaked into navigation: ${slug} in ${file}`);
  }
  assert.match(html, /<h1[\s>]/, `A page is missing its main heading: ${file}`);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  for (const [anchor] of html.matchAll(/<a\b[^>]*>/g)) {
    const href = anchor.match(/\bhref="([^"]*)"/)?.[1]?.replaceAll("&amp;", "&");
    if (!href) continue;
    const external = isExternalLink(href, { site: canonical ?? "http://local.test", base });
    if (external) {
      assert.match(anchor, /\btarget="_blank"/, `Off-blog link must open in a new tab in ${file}: ${href}`);
      const rel = anchor.match(/\brel="([^"]*)"/)?.[1]?.split(/\s+/) ?? [];
      assert.ok(rel.includes("noopener") && rel.includes("noreferrer"), `Unsafe external link in ${file}: ${href}`);
    } else {
      assert.doesNotMatch(anchor, /\btarget="_blank"/, `Internal link must stay in the current tab in ${file}: ${href}`);
    }
  }
  if (canonical) {
    const url = new URL(canonical);
    assert.equal(url.pathname, `${base}${relative(root, file).split(sep).join("/")}`,
      `Incorrect canonical path in ${relative(root, file)}`);
    const image = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(image && new URL(image).origin === url.origin
      && ["assets/", "_astro/"].some(directory => new URL(image).pathname.startsWith(`${base}${directory}`)),
      `Incorrect social image in ${relative(root, file)}`);
    const imagePath = withoutBasePath(new URL(image).pathname, base);
    const png = await readFile(resolve(root, `.${imagePath}`));
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "Social previews must be real PNG images.");
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    assert.match(html, /<meta property="og:image:type" content="image\/png"/);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image"/);
  }
  for (const [, encoded] of html.matchAll(/(?:href|src|action)="([^"]+)"/g)) {
    const href = encoded.replaceAll("&amp;", "&");
    assert.notEqual(href, "#", `A dead placeholder link appeared in ${file}`);
    assert.ok(!href.startsWith("javascript:"), "Script URLs are not allowed.");
    const url = new URL(href, `http://local.test${base}${relative(root, file).split(sep).join("/")}`);
    if (url.origin !== "http://local.test") continue;
    const pathname = withoutBasePath(decodeURIComponent(url.pathname), base);
    assert.ok(pathname !== undefined, `A local URL escaped BLOG_BASE_PATH: ${href} in ${relative(root, file)}`);
    const target = resolve(root, pathname === "/" ? "index.html" : `.${pathname}`);
    const rel = relative(root, target);
    assert.ok(!rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel), "A public URL escaped the output directory.");
    assert.ok((await stat(target)).isFile(), `Missing linked output: ${href} in ${relative(root, file)}`);
    if (url.hash && target.endsWith(".html")) {
      const targetHtml = target === file ? html : await readFile(target, "utf8");
      const anchor = decodeURIComponent(url.hash.slice(1));
      assert.ok(targetHtml.includes(`id="${anchor}"`), `Missing anchor ${href} in ${relative(root, file)}`);
    }
    references++;
  }
  if (relative(root, file).startsWith(`posts${sep}`) && html.includes("data-term=")) {
    const key = `/${relative(root, file).split(sep).join("/")}`;
    assert.ok(html.includes(`data-term="${key}"`), `Article discussion identity changed in ${file}`);
  }
}
const searchEntries = JSON.parse(await readFile(resolve(root, "search-index.json"), "utf8"));
assert.ok(Array.isArray(searchEntries) && searchEntries.length > 0, "Missing published search entries.");
for (const slug of excludedSlugs) {
  assert.ok(!searchEntries.some(entry => entry.url === withBasePath(`/posts/${slug}.html`, base)),
    `An excluded article leaked into search: ${slug}`);
}
const roadmap = JSON.parse(await readFile(resolve("src/content/roadmap.json"), "utf8")).filter(item => !item.draft);
const board = await readFile(resolve(root, "roadmap.html"), "utf8");
const history = await readFile(resolve(root, "roadmap/completed.html"), "utf8");
const done = roadmap.filter(item => item.workflow === "Done");
for (const [html, items] of [[board, roadmap], [history, done]]) {
  assert.equal([...html.matchAll(/\bdata-roadmap-card(?:\s|>)/g)].length, items.length, "Generated roadmap item count changed.");
  assert.doesNotMatch(html.replace(/\bQ[1-4] 20\d{2}\b/g, "reviewed calendar estimate").replace(/Reviewed status alignment on 20\d{2}-\d{2}-\d{2}:/g, "Reviewed status alignment:"), /msft\.ghe\.com|coreai-microsoft|coreai\/embr|dev\.azure\.com|teams\.microsoft|loop\.cloud|\b\d{2}\.\d{2}\.\d{4}\.\d\b|\b[a-f0-9]{40}\b|\b(?:December|January|Dec|Jan)\s*\d|\b2026-12(?:-\d{2})?\b|\b2027\b|\$\s*\d/i,
    "Public roadmap output must not contain private deployment evidence, billing targets, or prices.");
  for (const item of items) {
    assert.ok(html.includes(`data-id="${item.id}"`), `Missing roadmap card: ${item.id}`);
    assert.ok(html.includes(`data-roadmap-template="${item.id}"`), `Missing roadmap panel: ${item.id}`);
    assert.ok(html.includes(`id="feature-${item.id}"`), `Missing no-JavaScript feature detail: ${item.id}`);
    assert.ok(html.includes(`data-term="/roadmap/${item.id}.html"`), `Roadmap discussion identity changed: ${item.id}`);
    assert.ok(html.includes(`Roadmap #${item.number}</p>`), `Roadmap number changed: ${item.id}`);
    if (item.publicLink) assert.ok(html.includes(`href="${item.publicLink}"`), `Missing public guide: ${item.id}`);
    const card = html.match(new RegExp(`<(?:article|li)\\b[^>]*data-id="${item.id}"[^>]*>`))?.[0];
    assert.ok(card?.includes(`data-workflow="${item.workflow}"`), `Roadmap workflow drift: ${item.id}`);
    assert.ok(card.includes(`data-availability="${item.availability}"`), `Roadmap availability drift: ${item.id}`);
    if (item.relatedItem) {
      assert.ok(html.includes(`href="${withBasePath(`/roadmap.html?item=${item.relatedItem}#feature-${item.relatedItem}`, base)}"`),
        `Missing related public roadmap scope: ${item.id}`);
    }
  }
}
assert.ok(roadmap.every(item => !/privacy|first-party-onboarding|internal-automation/i.test(item.id)), "Internal-only work entered public membership.");
for (const item of roadmap) {
  const card = board.match(new RegExp(`<article\\b[^>]*data-id="${item.id}"[^>]*>[\\s\\S]*?</article>`))?.[0];
  assert.ok(card, `Missing ETA verification card: ${item.id}`);
  assert.ok(card.includes(`>${item.title}</a></h3>`), `Board card must lead with the title: ${item.id}`);
  assert.doesNotMatch(card, /availability-label|roadmap-item-number|article-engagement/, `Board card face must stay title-first: ${item.id}`);
  if (item.estimatedQuarter && item.workflow !== "Done") {
    const label = `${item.estimatedQuarter.slice(5)} ${item.estimatedQuarter.slice(0, 4)}`;
    assert.ok(card.includes(`ETA: ${label}`),
      `Missing reviewed estimated ETA: ${item.id}`);
  } else {
    assert.ok(!card.includes("ETA:"), `Unset or completed ETA must be hidden: ${item.id}`);
  }
  assert.ok(!board.includes("Estimated ETA"), "ETA must not have a redundant Estimated prefix.");
  assert.match(board, /ETAs use calendar-year quarters, are subject to change, and are not commitments/);
}
const doneColumn = board.match(/<section\b[^>]*data-workflow="Done"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? "";
assert.equal([...doneColumn.matchAll(/<article\b[^>]*data-roadmap-card(?![^>]*\bhidden)[^>]*>/g)].length, Math.min(6, done.length), "Done column must show the six most recent completions.");
assert.ok(doneColumn.includes(`View all ${done.length} completed`), "Done column must link to the full completed history.");
assert.match(doneColumn, /^<section\b[^>]*aria-label="Shipped"[^>]*>\s*<h2>Shipped <span data-column-count>/, "Done column must be labeled Shipped.");
for (const [name, html] of [["roadmap.html", board], ["roadmap/completed.html", await readFile(resolve(root, "roadmap/completed.html"), "utf8")]]) {
  assert.doesNotMatch(html, /<h2>Done\b|aria-label="Done"|Work status: <strong>Done</, `${name} must show Done work as Shipped.`);
  const templates = new Map([...html.matchAll(/<template data-roadmap-template="([^"]+)">([\s\S]*?)<\/template>/g)].map(match => [match[1], match[2]]));
  assert.ok(done.every(item => templates.has(item.id)), `${name} must render a detail template for every completed item.`);
  for (const item of roadmap.filter(item => templates.has(item.id))) {
    const label = item.workflow === "Done" ? "Shipped" : item.workflow;
    assert.ok(templates.get(item.id).includes(`Work status: <strong>${label}</strong>`), `${name} must label ${item.id} as ${label}.`);
  }
}
assert.doesNotMatch(board, /roadmap-legend|Availability is shown separately|name="availability"/, "Board must not show availability legend or filter.");
for (const id of ["stack-management", "zone-redundancy", "multi-region-resilience", "builder-docs-mcp", "portal-connector-setup"]) {
  const item = roadmap.find(item => item.id === id);
  assert.ok(item, `Missing approved public scope: ${id}`);
  assert.equal(item.workflow, ["builder-docs-mcp", "stack-management"].includes(id) ? "In progress" : "Backlog");
  assert.equal(item.availability, "Not yet available");
  assert.equal(item.completedDate, undefined);
  assert.equal(item.publicLink, undefined, `Unapproved endpoint or public link: ${id}`);
  assert.ok(!history.includes(`data-id="${id}"`), `Unavailable new scope entered completed history: ${id}`);
  const entry = searchEntries.find(entry => entry.kind === "Roadmap" && entry.url === withBasePath(`/roadmap.html?item=${id}#feature-${id}`, base));
  assert.ok(entry, `Missing approved public scope in search: ${id}`);
  assert.equal(entry.title, `#${item.number} ${item.title}`);
  assert.equal(entry.summary, item.summary);
}
assert.match(board, /anonymous, read-only access/);
assert.match(board, /not Builder-managed MCP hosting, app administration, or access to private documentation/);
assert.match(board, /Builder documentation MCP server is not available today/);
assert.match(board, /choose and set up a supported Azure managed connector directly in the Builder portal/);
assert.match(board, /Backlog for discovery; supported connectors, setup steps, and permissions remain to be defined/);
assert.match(board, /including in the app-create flow, where customers can provision a new service or select an existing one/);
for (const [id, title] of [
  ["public-preview-portal-ux", "Prepare the Builder portal experience for public preview"],
  ["contextual-ui-feedback", "Send feedback from the task you are working on"],
  ["stable-outbound-ip-addresses", "Use predictable outbound addresses for downstream allowlists"],
  ["stable-outbound-ip-addresses", "Static outbound IPs"],
  ["stable-outbound-ip-addresses", "dedicated static outbound IP addresses are closed as not planned"],
]) {
  assert.ok(!roadmap.some(item => item.id === id), `Withdrawn item must remain nonpublic: ${id}`);
  assert.ok(!JSON.stringify(searchEntries).includes(id), `Withdrawn item leaked into search/API membership: ${id}`);
  for (const file of htmlFiles) {
    const html = await readFile(file, "utf8");
    assert.ok(!html.includes(id) && !html.includes(title), `Withdrawn roadmap item leaked into ${file}`);
  }
}
for (const id of ["create-and-connect-external-services", "custom-error-pages", "custom-stopped-app-pages", "builder-ui-accessibility-remediation"]) {
  const item = roadmap.find(item => item.id === id);
  assert.ok(item, `Missing reviewed current-state scope: ${id}`);
  assert.equal(item.availability, id === "custom-stopped-app-pages" ? "Public preview" : "Not yet available");
  assert.equal(item.workflow, id === "custom-stopped-app-pages" ? "Done" : id === "create-and-connect-external-services" ? "In progress" : "Backlog");
  assert.equal(item.completedDate, undefined);
  const card = board.match(new RegExp(`<article\\b[^>]*data-id="${id}"[^>]*>`))?.[0];
  assert.ok(card && !card.includes("data-completed="), `Fabricated completion date: ${id}`);
  const entry = searchEntries.find(entry => entry.kind === "Roadmap" && entry.url === withBasePath(`/roadmap.html?item=${id}#feature-${id}`, base));
  assert.equal(entry?.title, `#${item.number} ${item.title}`);
}
const historyRows = [...history.matchAll(/<li\b[^>]*data-roadmap-card[^>]*>[\s\S]*?<\/li>/g)].map(match => match[0]);
assert.equal(historyRows.length, done.length, "Every completed item must render as a row without JavaScript.");
for (const row of historyRows) {
  const item = done.find(item => row.includes(`data-id="${item.id}"`));
  assert.ok(item, "Unknown completed row.");
  assert.ok(row.includes(`>${item.title}</a></h3>`), `Completed row must lead with the title: ${item.id}`);
  assert.ok(row.includes(item.completedDate ? `Completed <time datetime="${item.completedDate}">` : "Date not recorded"), `Completed row date: ${item.id}`);
  assert.doesNotMatch(row, /availability-label|roadmap-item-number|article-engagement|<p>[^<]*<\/p>\s*<p/, `Completed row face must stay compact: ${item.id}`);
  assert.ok(!row.replace(/<[^>]*>/g, "").includes(item.summary), `Completed row must keep the summary in details: ${item.id}`);
  assert.ok(!/\shidden(?:[\s>=])/.test(row.match(/<li\b[^>]*>/)[0]), `No-JavaScript history must show every row: ${item.id}`);
}
const quarterOf = item => item.completedDate ? `Q${Math.ceil(Number(item.completedDate.slice(5, 7)) / 3)} ${item.completedDate.slice(0, 4)}` : "Completion date not recorded";
const groups = [...history.matchAll(/<section\b[^>]*data-completed-group[^>]*>\s*<h2>([^<]+)<\/h2>([\s\S]*?)<\/ol>\s*<\/section>/g)];
assert.deepEqual(groups.map(match => match[1]), [...new Set(historyRows.map(row => quarterOf(done.find(item => row.includes(`data-id="${item.id}"`)))))],
  "Completed history must be grouped by completion quarter, newest first, with undated work last.");
for (const [, label, body] of groups) {
  for (const item of done.filter(item => body.includes(`data-id="${item.id}"`))) assert.equal(quarterOf(item), label, `Wrong quarter group: ${item.id}`);
}
assert.match(history, /data-page-size="15"/, "Completed history must paginate 15 items per page.");
assert.match(history, /<nav class="roadmap-pagination" data-roadmap-pagination aria-label="Completed work pages" hidden><\/nav>/,
  "Pagination must be a progressive enhancement hidden without JavaScript.");
assert.doesNotMatch(history, /Availability is shown separately/);
const undatedRow = history.match(/<li\b[^>]*data-id="custom-stopped-app-pages"[^>]*>[\s\S]*?<\/li>/)?.[0];
assert.ok(undatedRow?.includes("Date not recorded"), "Unknown completion must be explicit.");
assert.ok(!undatedRow.includes("<time") && !undatedRow.includes("data-completed="), "Undated completion must not fabricate a timestamp.");
const historyCards = [...history.matchAll(/<li\b[^>]*data-id="[^"]+"[^>]*>/g)].map(match => match[0]);
const firstUndated = historyCards.findIndex(card => !card.includes("data-completed="));
assert.ok(firstUndated >= 0 && historyCards.slice(firstUndated).every(card => !card.includes("data-completed=")),
  "Undated completions must follow dated history.");
const runtimeLogs = roadmap.find(item => item.id === "runtime-logs");
assert.equal(runtimeLogs?.workflow, "Done");
assert.equal(runtimeLogs?.availability, "Public preview");
assert.equal(runtimeLogs?.completedDate, undefined);
const runtimeRow = history.match(/<li\b[^>]*data-id="runtime-logs"[^>]*>[\s\S]*?<\/li>/)?.[0];
assert.ok(runtimeRow?.includes("Date not recorded") && !runtimeRow.includes("<time"),
  "Accepted runtime logs must appear in history without an invented completion date.");
assert.match(board, /following or reconnecting may miss or repeat lines/);
assert.match(board, /does not establish distinct stdout\/stderr attribution, complete process-output capture, or qualification of a particular deployed build/);
for (const id of ["azure-policy-support", "defender-for-cloud-support", "application-insights-integration", "native-persistent-storage", "billing", "azure-cli-integration", "azure-cli-native-commands", "static-web-apps-migration", "hosted-functions", "pull-request-previews", "persistent-environment-grouping", "guided-setup", "azure-activity-logs", "vnet-integration", "private-endpoint-support", "nextjs-app-router-standalone", "next-production-region-batch", "sovereign-cloud-support", "air-gapped-cloud-support", "vscode-extension", "rayfin-integration"]) {
  const card = board.match(new RegExp(`<article\\b[^>]*data-id="${id}"[^>]*>`))?.[0];
  assert.ok(card, `Missing planned roadmap card: ${id}`);
  assert.ok(card.includes(`data-workflow="${["azure-policy-support", "azure-policy-built-ins", "azure-cli-integration", "billing", "pull-request-previews", "guided-setup", "nextjs-app-router-standalone", "next-production-region-batch", "vscode-extension", "rayfin-integration", "vnet-integration"].includes(id) ? "In progress" : "Backlog"}"`), `Incorrect planned work status: ${id}`);
  assert.ok(card.includes(`data-availability="${id === "pull-request-previews" ? "Private preview" : id === "guided-setup" ? "Public preview" : "Not yet available"}"`), `Incorrect planned integration availability: ${id}`);
  assert.ok(!card.includes("data-completed="), `Planned integration must not have a completion date: ${id}`);
  assert.ok(!history.includes(`data-id="${id}"`), `Planned integration leaked into completed history: ${id}`);
}
assert.ok(!board.includes("azure-policy-built-ins") && !history.includes("azure-policy-built-ins"),
  "The withdrawn Azure Policy catalog alias must not render publicly.");
assert.ok(!searchEntries.some(entry => entry.url.includes("azure-policy-built-ins")), "The withdrawn Azure Policy catalog alias must not be searchable.");
const connector = roadmap.find(item => item.id === "managed-connector-integration");
assert.equal(connector?.workflow, "Done");
assert.equal(connector?.availability, "Public preview");
assert.equal(connector?.completedDate, undefined);
const connectorRow = history.match(/<li\b[^>]*data-id="managed-connector-integration"[^>]*>[\s\S]*?<\/li>/)?.[0];
assert.ok(connectorRow?.includes("Date not recorded"), "Connector completion must remain undated.");
assert.ok(!connectorRow.includes("<time") && !connectorRow.includes("data-completed="), "Connector review must not invent a completion date.");
for (const [id, workflow, availability] of [
  ["azure-resources", "In progress", "Not yet available"],
  ["scale-to-zero", "Done", "Public preview"],
]) {
  const card = board.match(new RegExp(`<article\\b[^>]*data-id="${id}"[^>]*>`))?.[0];
  assert.ok(card?.includes(`data-workflow="${workflow}"`) && card.includes(`data-availability="${availability}"`),
    `Missing reviewed status correction: ${id}`);
  assert.equal(history.includes(`data-id="${id}"`), workflow === "Done", `Completed history must match current workflow: ${id}`);
}
assert.match(board, /Initial delivery is planned as an Azure CLI extension/);
assert.match(board, /Native built-in Azure CLI commands are a later capability tracked separately; completing the extension does not complete that native-command work/);
assert.match(board, /follows the initial Azure CLI extension, which is tracked separately; shipping that extension does not complete this native-command capability/);
for (const id of ["azure-cli-integration", "azure-cli-native-commands", "static-web-apps-migration", "hosted-functions", "pull-request-previews", "persistent-environment-grouping", "vnet-integration", "private-endpoint-support", "runtime-logs", "service-connections", "azure-activity-logs", "azure-policy-support", "azure-resources", "builder-portal", "github-repositories", "nextjs-app-router-standalone"]) {
  const item = roadmap.find(item => item.id === id);
  const entry = searchEntries.find(entry => entry.kind === "Roadmap" && entry.url.includes(`?item=${id}#`));
  assert.ok(item && entry, `Missing separate planned search item: ${id}`);
  assert.equal(entry.title, `#${item.number} ${item.title}`, `Incorrect planned search title: ${id}`);
  assert.equal(entry.summary, item.summary, `Incorrect planned search scope: ${id}`);
}
assert.match(board, /Migration tooling is not available today/);
assert.match(board, /Coming soon does not establish available migration tooling or a shipped canvas migration path/);
assert.match(board, /Hosted functions are not available today/);
assert.match(board, /does not promise exact Static Web Apps parity, automatic migration of Static Web Apps functions, support for background triggers, or a shipped Azure Functions integration/);
assert.match(board, /creating, updating, and cleaning up previews with the pull-request lifecycle, with an intended stable URL for each preview/);
assert.match(board, /Ephemeral previews are in Private preview/);
assert.doesNotMatch(board, /Ephemeral previews are not available today/);
assert.match(board, /Persistent-environment grouping is not available today/);
assert.match(board, /does not promise deployment slots, platform-managed traffic splitting, automatic promotion, A\/B routing, or shared state between apps/);
for (const id of ["pull-request-previews", "persistent-environment-grouping"]) {
  assert.doesNotMatch(JSON.stringify(roadmap.find(item => item.id === id)), /Ignite|\bdemo\b/i,
    `Environment roadmap must not expose internal demo targets: ${id}`);
}
assert.match(board, /Selecting an attached user-assigned identity with identityResourceId supports user-assigned-only export; a system-assigned companion is not required/);
assert.match(board, /Without identityResourceId, a system-assigned app identity is required/);
assert.doesNotMatch(board, /requires a system-assigned app identity to remain enabled, even when selecting/);
assert.match(board, /identity-only update can redeploy retained build output without rebuilding source/);
assert.match(board, /Creation access setup can be skipped and configured later/);
assert.match(board, /does not assert required sign-in by default for every new app/);
assert.match(board, /BCP081[\s\S]*does not establish strong typing or property-schema validation/);
assert.match(board, /Follow supports one replica, not all replicas or JSON, for up to ten minutes and may end sooner/);
assert.match(board, /Portal streams up to five instances/);
assert.match(board, /supported GitHub repositories without builder\.yaml, then review it in Settings/);
assert.match(board, /Explicit manifests remain authoritative; ambiguous repository shapes fail/);
assert.match(board, /safeguards and end-to-end shared-preview qualification remain unfinished/);
assert.match(board, /not a new hosted qualification result or completion of the broader onboarding journey/);
assert.match(board, /runtime-only application settings, has shipped in Public preview\. Shipped describes this bounded baseline only; it is not general availability/);
assert.ok(history.includes('data-id="service-connections"'), "Shipped Connections must appear in completed history.");
assert.match(board, /eleven enabled profiles, but an enabled configuration or a successful save does not establish qualified service operations/);
assert.match(board, /are not part of this shipped baseline and are not promised here/);
assert.match(board, /protected-credential, and released CLI qualification/);
assert.match(board, /released-package qualification is not assumed/);
assert.match(board, /Static browser frontends do not receive server-side values/);
assert.match(board, /Azure Activity Log already records sampled Builder ARM resource create, update, delete, and policy-denial events/);
assert.match(board, /Require a tag on resources policy can deny a Builder app resource update when its required tag is missing/);
assert.match(board, /Broader service-specific policy coverage remains under qualification/);
assert.match(board, /does not establish broad compliance assurance or a shipped Builder-specific policy pack/);
assert.match(board, /the existing preview offer remains unchanged/);
assert.match(board, /not live charging or a completed billing implementation/);
assert.match(board, /outbound VNet integration is not available today/);
assert.match(board, /private inbound endpoints for Builder apps are not available today/);
assert.match(board, /not outbound VNet integration or private access to Builder management endpoints/);
assert.match(board, /hosted Server Actions remain unresolved and broader qualification is pending/);
assert.match(board, /canonical sample now includes the merged standalone asset-packaging correction/);
assert.match(board, /Next\.js 16\.4\.4 with React and React DOM 19\.3\.1/);
assert.match(board, /Real authenticated Server Action POSTs still returned HTTP 500 in every phase/);
assert.match(board, /retained-artifact redeployment, and rollback to the original retained version also passed within that experiment/);
assert.match(board, /ARM ZIP deployment does not validate GitHub source acquisition or push workflows/);
assert.match(board, /partially qualified, not official support/);
assert.match(board, /Local CI alone does not establish cloud support/);
assert.doesNotMatch(JSON.stringify(roadmap.find(item => item.id === "nextjs-app-router-standalone")),
  /builderapps\.dev|\/subscriptions\/|\/resourceGroups\/|\b(?:dep|ver)_|\b[a-f0-9]{40}\b|\b[a-f0-9]{64}\b|1060516640|seligj95|session-state|\/Users\/|under review|16\.3\.7|19\.2\.8/i,
  "Next.js roadmap must not expose test-app resources or personal receipt data.");
assert.doesNotMatch(JSON.stringify(searchEntries).replace("The Q2 2027 target is an estimate, not a GA announcement or commitment.", ""), /\b(?:December|January|Dec|Jan)\s*\d|\b2027\b|\$\s*\d/i,
  "Public search output must not expose billing targets or prices.");
assert.deepEqual(searchEntries.filter(entry => entry.kind === "Roadmap").map(entry => {
  const path = withoutBasePath(entry.url, base);
  return /^\/roadmap\.html\?item=([a-z0-9]+(?:-[a-z0-9]+)*)#feature-\1$/.exec(path ?? "")?.[1];
}).sort(), roadmap.map(item => item.id).sort(), "Search must include every published roadmap ID exactly once.");
for (const entry of searchEntries) {
  const path = withoutBasePath(entry.url, base);
  assert.ok(path && (entry.kind === "Article"
    ? /^\/posts\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(path)
    : entry.kind === "Roadmap" && /^\/roadmap\.html\?item=([a-z0-9]+(?:-[a-z0-9]+)*)#feature-\1$/.test(path)),
  `Invalid public search URL: ${entry.url}`);
  assert.ok((await stat(resolve(root, `.${path.split(/[?#]/)[0]}`))).isFile(), `Missing search target: ${entry.url}`);
}
console.log(`Verified ${htmlFiles.length} HTML pages, ${references} local references, ${roadmap.length} roadmap items (${done.length} completed), and draft exclusion in ${root}.`);
