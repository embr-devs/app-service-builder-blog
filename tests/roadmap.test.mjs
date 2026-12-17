import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";
import { z } from "astro/zod";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const items = JSON.parse(await read("src/content/roadmap.json"));
const searchSource = ts.transpileModule(await read("src/lib/search.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
const compiled = ts.transpileModule(await read("src/scripts/roadmap.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;

const permanentIds = [
  "static-site-deployment", "web-app-deployment", "api-deployment", "full-stack-deployment",
  "github-repositories", "github-actions", "guided-setup", "builder-portal", "command-line",
  "github-copilot", "azure-resources", "deployment-history", "rollback-recovery", "build-logs",
  "runtime-logs", "application-metrics", "github-sign-in", "entra-sign-in", "cpu-memory-autoscaling",
  "scale-to-zero", "custom-domains", "service-connections", "application-secrets", "managed-identity",
  "pull-request-previews", "enterprise-managed-users", "key-vault-secrets", "zip-source-deployment",
  "http-autoscaling", "runtime-log-export", "portal-templates", "azure-cli-integration",
  "azure-powershell-integration", "postgres-db-primitive", "azure-activity-logs",
  "azure-policy-support", "defender-for-cloud-support", "application-insights-integration",
  "native-persistent-storage", "billing", "azure-policy-built-ins", "azure-cli-native-commands",
  "static-web-apps-migration", "hosted-functions", "persistent-environment-grouping",
  "vnet-integration", "private-endpoint-support", "nextjs-app-router-standalone",
  "next-production-region-batch", "sovereign-cloud-support", "air-gapped-cloud-support",
  "managed-connector-integration", "public-preview-portal-ux", "vscode-extension",
  "stack-management", "zone-redundancy", "multi-region-resilience", "builder-docs-mcp",
  "create-and-connect-external-services", "custom-error-pages", "custom-stopped-app-pages",
  "contextual-ui-feedback", "builder-ui-accessibility-remediation", "stable-outbound-ip-addresses",
  "rayfin-integration", "github-enterprise-cloud", "http-request-logs", "portal-connector-setup",
  "route-based-sign-in-rules", "mcp-server-authorization",
  "global-app-endpoint-edge-routing", "connection-reachability-access-validation",
  "configurable-health-checks", "multiple-backend-components", "service-level-agreement", "built-in-managed-cache",
  "inbound-access-restrictions",
  "builtin-app-alerts", "deployment-linked-errors", "builtin-usage-analytics",
];
const approvedSlaEstimate = "The Q2 2027 target is an estimate, not a GA announcement or commitment.";
const publicGuides = new Set([
  "https://github.com/microsoft/azure-app-service-builder/issues/29",
  "https://builder.appservice.azure.com/docs/resources/feature-status/",
  "https://builder.appservice.azure.com/docs/guides/managed-identity/",
  "https://builder.appservice.azure.com/docs/guides/authentication/",
  "https://builder.appservice.azure.com/docs/guides/scaling/#scale-to-zero",
  "https://builder.appservice.azure.com/docs/guides/scaling/#http-autoscaling-without-sleeping",
  "https://builder.appservice.azure.com/docs/guides/runtime-logs-log-analytics/",
  "https://builder.appservice.azure.com/docs/guides/deploy-zip-source/",
  "https://builder.appservice.azure.com/docs/guides/source-control/#create-from-a-portal-template",
  "https://builder.appservice.azure.com/docs/guides/source-control/",
  "https://builder.appservice.azure.com/docs/quickstarts/portal/",
  "https://builder.appservice.azure.com/docs/guides/provision-with-templates/",
  "https://builder.appservice.azure.com/docs/guides/security/#govern-resource-metadata",
  "https://builder.appservice.azure.com/docs/guides/logging-and-monitoring/#review-resource-management-activity",
  "https://github.com/AzureAppService/app-service-builder-nextjs",
]);

test("all 80 retained records preserve permanent IDs while only approved items are public", () => {
  assert.equal(items.length, 80);
  assert.equal(new Set(items.map(item => item.id)).size, 80);
  assert.equal(new Set(items.map(item => item.number)).size, 80);
  assert.deepEqual([...items].sort((a, b) => a.number - b.number).map(item => item.id), permanentIds);
  assert.deepEqual([...items].map(item => item.number).sort((a, b) => a - b), Array.from({ length: 80 }, (_, i) => i + 1));
  for (const item of items) {
    assert.ok(Number.isSafeInteger(item.number) && item.number > 0);
    assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.notEqual(item.id, "completed");
    assert.ok(item.title && item.summary && item.description && item.rationale);
    assert.equal(item.provisional, false);
    if (["static-site-deployment", "web-app-deployment", "api-deployment", "full-stack-deployment", "github-repositories", "builder-portal", "deployment-history", "build-logs", "cpu-memory-autoscaling"].includes(item.id)) {
      assert.equal(item.availability, "Public preview");
      assert.equal(item.provisional, false);
      assert.equal(item.workflow, "Done");
      assert.equal(item.completedDate, "2026-10-12");
    } else if (["azure-resources", "scale-to-zero"].includes(item.id)) {
      assert.equal(item.workflow, item.id === "azure-resources" ? "In progress" : "Done");
      assert.equal(item.availability, item.id === "azure-resources" ? "Not yet available" : "Public preview");
      assert.equal(item.completedDate, "2026-11-09");
      assert.match(item.rationale, /Reviewed status alignment on 2026-11-10/);
      assert.match(item.rationale, /supersedes earlier workflow and availability statements/);
    } else if (["command-line", "github-copilot", "rollback-recovery"].includes(item.id)) {
      assert.equal(item.availability, "Public preview");
      assert.equal(item.provisional, false);
      assert.equal(item.workflow, "Done");
      assert.equal(item.completedDate, "2026-11-09");
      assert.match(item.rationale, /completion date records this review confirmation, not the original release date/);
      assert.match(item.rationale, /does not broaden the documented capability scope/);
    } else if (["github-sign-in", "entra-sign-in", "managed-identity", "zip-source-deployment", "http-autoscaling", "runtime-log-export", "portal-templates"].includes(item.id)) {
      assert.equal(item.availability, "Public preview");
      assert.equal(item.workflow, "Done");
      assert.equal(item.completedDate, "2026-10-31");
      assert.match(item.rationale, /confirmation|confirmed/);
      assert.match(item.rationale, /not (?:its |the )?original release date/);
      assert.match(item.rationale, /development and test workloads, not production/);
      assert.ok(item.publicLink);
    } else if (item.id === "runtime-logs") {
      assert.equal(item.availability, "Public preview");
      assert.equal(item.workflow, "Done");
      assert.equal(item.completedDate, undefined);
    } else if (item.id === "service-connections") {
      assert.equal(item.availability, "Public preview");
      assert.equal(item.provisional, false);
      assert.equal(item.workflow, "Done");
      assert.equal(item.completedDate, undefined);
      assert.equal(item.estimatedQuarter, undefined);
    } else if (["github-actions", "guided-setup", "pull-request-previews", "application-secrets", "postgres-db-primitive", "billing", "azure-policy-support", "azure-policy-built-ins", "nextjs-app-router-standalone", "next-production-region-batch", "vscode-extension"].includes(item.id)) {
      assert.equal(item.availability, item.id === "pull-request-previews" ? "Private preview"
        : item.id === "guided-setup" ? "Public preview" : "Not yet available");
      assert.equal(item.provisional, false);
      assert.equal(item.workflow, "In progress");
      assert.equal(item.completedDate, undefined);
    } else if (item.id === "managed-connector-integration") {
      assert.equal(item.availability, "Public preview");
      assert.equal(item.workflow, "Done");
      assert.equal(item.completedDate, undefined);
    } else if (["rayfin-integration", "http-request-logs"].includes(item.id)) {
      assert.equal(item.availability, "Not yet available");
      assert.equal(item.workflow, "In progress");
      assert.equal(item.completedDate, undefined);
    } else if (["application-metrics", "custom-domains", "enterprise-managed-users", "key-vault-secrets", "azure-cli-integration", "azure-powershell-integration", "azure-activity-logs", "defender-for-cloud-support", "application-insights-integration", "native-persistent-storage", "azure-cli-native-commands", "static-web-apps-migration", "hosted-functions", "persistent-environment-grouping", "vnet-integration", "private-endpoint-support", "sovereign-cloud-support", "air-gapped-cloud-support", "public-preview-portal-ux"].includes(item.id)) {
      assert.equal(item.availability, "Not yet available");
      assert.equal(item.provisional, false);
      assert.equal(item.workflow, ["azure-cli-integration", "azure-powershell-integration", "vnet-integration", "custom-domains"].includes(item.id) ? "In progress" : "Backlog");
      assert.equal(item.completedDate, undefined);
    } else if (permanentIds.slice(54, 58).includes(item.id)) {
      assert.equal(item.availability, "Not yet available");
      assert.equal(item.workflow, item.id === "builder-docs-mcp" ? "Closed" : item.id === "stack-management" ? "In progress" : "Backlog");
      assert.equal(item.completedDate, undefined);
    } else if (item.id === "custom-stopped-app-pages") {
      assert.equal(item.availability, "Public preview");
      assert.equal(item.workflow, "Done");
      assert.equal(item.completedDate, undefined);
    } else if (permanentIds.slice(58).includes(item.id)) {
      assert.equal(item.availability, "Not yet available");
      assert.equal(item.workflow, ["create-and-connect-external-services", "connection-reachability-access-validation"].includes(item.id) ? "In progress" : item.id === "stable-outbound-ip-addresses" ? "Closed" : "Backlog");
      assert.equal(item.completedDate, undefined);
    } else {
      assert.fail(`Roadmap item has no reviewed state assertion: ${item.id}`);
    }
    const { publicLink, estimatedQuarter, ...copy } = item;
    if (estimatedQuarter) assert.match(estimatedQuarter, /^20\d{2}-Q[1-4]$/);
    if (publicLink) assert.ok(publicGuides.has(publicLink), `Unreviewed public guide: ${publicLink}`);
    assert.doesNotMatch(JSON.stringify(copy).replaceAll("Azure NAT Gateway", "Azure gateway"), /https?:\/\/|coreai-microsoft|coreai\/embr|dev\.azure\.com|msft\.ghe\.com|teams\.microsoft|loop\.cloud|\b(?:EV2|Prometheus|NAT|Kusto)\b|\b\d{2}\.\d{2}\.\d{4}\.\d\b|\b[a-f0-9]{40}\b|\b(?:build|run|definition)\s*\d{6,}\b/i);
    assert.doesNotMatch(JSON.stringify(copy).replace(/Reviewed status alignment on 20\d{2}-\d{2}-\d{2}:/g, "Reviewed status alignment:").replace(approvedSlaEstimate, ""), /\b(?:December|January|Dec|Jan)\s*\d|\b2026-12(?:-\d{2})?\b|\b2027\b|\$\s*\d/i);
  }
  const published = items.filter(item => !item.draft);
  assert.equal(published.length, 75);
  assert.deepEqual(["Backlog", "In progress", "Done"].map(state => published.filter(item => item.workflow === state).length), [31, 20, 24]);
  assert.deepEqual(["Not yet available", "Private preview", "Public preview", "GA"].map(state => published.filter(item => item.availability === state).length), [49, 1, 25, 0]);
});

test("GitHub Enterprise Cloud has a separate unavailable scope without private planning links or commitments", () => {
  const item = items.find(item => item.id === "github-enterprise-cloud");
  assert.equal(item.number, 66);
  assert.equal(item.workflow, "Backlog");
  assert.equal(item.availability, "Not yet available");
  assert.equal(item.completedDate, undefined);
  assert.equal(item.publicLink, "https://github.com/microsoft/azure-app-service-builder/issues/29");
  assert.match(item.description, /GitHub Enterprise Cloud[\s\S]*\*\.ghe\.com/);
  assert.match(item.description, /Existing github\.com repository support does not establish support/);
  assert.match(item.description, /does not promise GitHub Enterprise Server support/);
  assert.equal(item.estimatedQuarter, "2027-Q2");
  assert.match(item.rationale, /reviewed ETA estimate supersedes earlier ETA or delivery-quarter statements below; it remains subject to change/);
  const { estimatedQuarter, rationale, ...prose } = item;
  assert.doesNotMatch(JSON.stringify(prose) + rationale.replace(/^Reviewed status alignment on \d{4}-\d\d-\d\d:/, ""), /msft\.ghe\.com|2685|\bQ[1-4]\b|\b20\d\d-\d\d-\d\d\b/);
});

test("HTTP request logs and metrics retain distinct unfinished customer scopes", () => {
  const logs = items.find(item => item.id === "http-request-logs");
  assert.equal(logs.number, 67);
  assert.equal(logs.workflow, "In progress");
  assert.equal(logs.availability, "Not yet available");
  assert.equal(logs.estimatedQuarter, "2026-Q4");
  assert.equal(logs.completedDate, undefined);
  assert.match(logs.description, /Portal[\s\S]*under development and is not yet available/);
  assert.match(logs.description, /distinct from application runtime stdout\/stderr logs and aggregate HTTP metrics/);
  const metrics = items.find(item => item.id === "application-metrics");
  assert.equal(metrics.workflow, "Backlog");
  assert.equal(metrics.availability, "Not yet available");
  assert.equal(metrics.estimatedQuarter, "2026-Q4");
  assert.match(metrics.description, /HTTP metrics work is in progress, while runtime metrics remain Backlog/);
  const stack = items.find(item => item.id === "stack-management");
  assert.equal(stack.workflow, "In progress");
  assert.equal(stack.estimatedQuarter, "2027-Q1");
  assert.match(stack.description, /In progress records discovery, not delivery/);
  const creation = items.find(item => item.id === "create-and-connect-external-services");
  assert.equal(creation.workflow, "In progress");
  assert.equal(creation.availability, "Not yet available");
  assert.equal(creation.estimatedQuarter, undefined);
  assert.match(creation.description, /creation experience is under development/);
  assert.ok(!items.some(item => item.id === "app-command-center"));
});

test("portal connector discovery and app-create service selection remain unavailable and distinct", () => {
  const creation = items.find(item => item.id === "create-and-connect-external-services");
  assert.match(creation.description, /including in the app-create flow, where customers can provision a new service or select an existing one/);
  assert.match(creation.description, /distinct from the existing connection-settings baseline and from Azure managed-connector integration/);
  const portalConnectors = items.find(item => item.id === "portal-connector-setup");
  assert.equal(portalConnectors.number, 68);
  assert.equal(portalConnectors.workflow, "Backlog");
  assert.equal(portalConnectors.availability, "Not yet available");
  assert.equal(portalConnectors.estimatedQuarter, "2027-Q1");
  assert.equal(portalConnectors.completedDate, undefined);
  assert.equal(portalConnectors.publicLink, undefined);
  assert.match(portalConnectors.description, /directly in the Builder portal, rather than configuring it separately in the Connector Namespace portal/);
  assert.match(portalConnectors.description, /Backlog for discovery; supported connectors, setup steps, and permissions remain to be defined/);
  assert.match(portalConnectors.description, /does not promise automatic owner consent or permission grants, a particular connector or provider catalog, or broad SaaS coverage/);
});
test("route-based authentication and MCP server authorization are separate, unavailable Backlog plans with estimated ETAs", () => {
  const route = items.find(item => item.id === "route-based-sign-in-rules");
  const mcp = items.find(item => item.id === "mcp-server-authorization");
  assert.deepEqual([route.number, route.title, mcp.number, mcp.title], [69, "route-based authentication", 70, "MCP server authorization"]);
  for (const item of [route, mcp]) {
    assert.equal(item.draft, undefined);
    assert.equal(item.workflow, "Backlog");
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.estimatedQuarter, "2027-Q1");
    assert.equal(item.completedDate, undefined);
    assert.equal(item.publicLink, undefined);
    assert.match(item.description, /not available today/);
  }
  assert.match(route.summary, /\/api\/\* or \/mcp can bypass platform sign-in or use different sign-in settings/);
  assert.match(mcp.summary, /OAuth authorization for Model Context Protocol \(MCP\) servers hosted on Builder, building on route-based authentication/);
  assert.match(mcp.description, /It builds on route-based authentication\. It is in Backlog/);
  assert.doesNotMatch(mcp.description, /documentation MCP server/);
});
test("global app endpoint exploration and connection validation are separate unavailable plans with estimated ETAs", () => {
  const edge = items.find(item => item.id === "global-app-endpoint-edge-routing");
  const validation = items.find(item => item.id === "connection-reachability-access-validation");
  assert.deepEqual([edge.number, edge.title, edge.workflow, validation.number, validation.title, validation.workflow],
    [71, "Global CDN and edge delivery", "Backlog", 72, "Connection reachability and access validation", "In progress"]);
  for (const item of [edge, validation]) {
    assert.equal(item.draft, undefined);
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.estimatedQuarter, "2027-Q1");
    assert.equal(item.completedDate, undefined);
    assert.equal(item.publicLink, undefined);
    assert.match(item.description, /not available today/);
    assert.match(item.rationale, /the ETA is an estimate, not a commitment/);
  }
  assert.match(edge.description, /static content from global edge locations, similar to Azure Static Web Apps/);
  assert.match(edge.description, /optional managed edge tier for caching, DDoS protection and custom-domain certificates/);
  assert.match(edge.description, /the provider and architecture have not been decided/);
  assert.match(edge.description, /Multi-region hosting and failover are tracked separately/);
  assert.match(validation.description, /from the Builder app's runtime context/);
  assert.match(validation.description, /separate from configuring a connection: saving or enabling a connection does not by itself establish reachability or access/);
});
test("December 7 additions stay unavailable Backlog plans distinct from shipped baselines", () => {
  const [health, backends, sla, cache] = ["configurable-health-checks", "multiple-backend-components", "service-level-agreement", "built-in-managed-cache"].map(id => items.find(item => item.id === id));
  assert.deepEqual([health, backends, sla, cache].map(item => [item.number, item.title, item.estimatedQuarter]),
    [[73, "Configurable health checks", undefined], [74, "Multiple backend components in one Builder App", undefined], [75, "Service-level agreement", "2027-Q2"], [76, "Built-in managed cache", undefined]]);
  for (const item of [health, backends, sla, cache]) {
    assert.equal(item.draft, undefined);
    assert.equal(item.workflow, "Backlog");
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.completedDate, undefined);
    assert.equal(item.publicLink, undefined);
  }
  assert.equal(sla.summary, "App Service Builder plans to have a service-level agreement when it reaches general availability. The agreement’s scope and terms are being defined. " + approvedSlaEstimate);
  assert.match(sla.description, /No service-level agreement is offered today/);
  assert.match(health.description, /separate from the shipped Rollback baseline/);
  assert.match(backends.description, /separate from the shipped full-stack baseline, which deploys a frontend with a single backend component/);
  assert.match(cache.description, /separate from using Connections to configure access to an existing Azure Managed Redis instance/);
  assert.match(cache.description, /cache engine, durability, capacity, supported features, limits, and pricing have not been decided/);
  for (const [id, quarter] of [["private-endpoint-support", "2027-Q1"], ["hosted-functions", "2027-Q2"]]) {
    const item = items.find(item => item.id === id);
    assert.equal(item.estimatedQuarter, quarter);
    assert.match(item.rationale, /^Reviewed status alignment on 2026-12-07:[\s\S]*reviewed ETA estimate supersedes earlier ETA/);
  }
});
test("inbound access restrictions stay an unavailable Backlog plan distinct from private endpoints and VNet integration", () => {
  const item = items.find(item => item.id === "inbound-access-restrictions");
  assert.deepEqual([item.number, item.title, item.workflow, item.availability, item.estimatedQuarter], [77, "Inbound access restrictions", "Backlog", "Not yet available", "2027-Q1"]);
  assert.equal(item.draft, undefined);
  assert.equal(item.completedDate, undefined);
  assert.equal(item.publicLink, undefined);
  assert.match(item.description, /separate item from Private endpoints and from VNet integration/);
  assert.match(item.description, /not available today/);
  assert.match(item.description, /no implementation or delivery commitment is implied/);
  assert.doesNotMatch(`${item.summary} ${item.description}`, /public endpoint|callers|firewall|rule model|Private Link|outbound|IP\b/i);
  assert.match(item.rationale, /the ETA is an estimate, not a commitment/);
});
test("observability additions stay unavailable Backlog plans without ETAs, separate from existing logs, metrics and health checks", () => {
  const cards = ["builtin-app-alerts", "deployment-linked-errors", "builtin-usage-analytics"].map(id => items.find(item => item.id === id));
  assert.deepEqual(cards.map(item => [item.number, item.title, item.workflow, item.availability, item.estimatedQuarter]), [
    [78, "Built-in app alerts", "Backlog", "Not yet available", undefined],
    [79, "Errors linked to deployments", "Backlog", "Not yet available", undefined],
    [80, "Built-in usage analytics", "Backlog", "Not yet available", undefined],
  ]);
  for (const item of cards) {
    assert.equal(item.draft, undefined);
    assert.equal(item.completedDate, undefined);
    assert.equal(item.publicLink, undefined);
    assert.equal(item.summary, `${item.title} are on the roadmap in Backlog and are not available today.`);
    assert.match(item.description, /remain to be defined\. It is separate from [\s\S]*No implementation or delivery commitment is implied\.$/);
    assert.match(item.rationale, /with no ETA shown[\s\S]*no delivery date or commitment is implied/);
  }
  assert.match(cards[0].description, /separate from Builder's deployment-time health checks and from monitoring you configure yourself/);
  assert.match(cards[1].description, /separate from existing deployment history and deployment failure logs/);
  assert.match(cards[2].description, /without requiring Application Insights or other instrumentation[\s\S]*separate from HTTP request logs and customer runtime metrics/);
});
test("static outbound IPs stay withdrawn as closed and not planned, recommending VNet integration plus NAT Gateway", () => {
  const item = items.find(item => item.id === "stable-outbound-ip-addresses");
  assert.equal(item.number, 64);
  assert.equal(item.draft, true);
  assert.equal(item.workflow, "Closed");
  assert.equal(item.closedReason, "Not planned");
  assert.equal(item.availability, "Not yet available");
  assert.equal(item.completedDate, undefined);
  const prose = `${item.summary} ${item.description} ${item.rationale}`;
  assert.match(prose, /closed as not planned/i);
  assert.match(item.description, /virtual network integration, once it is supported, together with Azure NAT Gateway/);
  assert.match(item.rationale, /no capability was released to customers/);
  assert.doesNotMatch(prose, /\bShipped\b|recorded as Done|engineering work is recorded/i);
});
test("withdrawn items retain identities but are excluded from all public roadmap consumers", async () => {
  const source = ts.transpileModule(await read("src/lib/roadmap.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  runInNewContext(source, { exports, require: () => ({ getCollection: async () => items.map(item => ({ id: item.id, data: item })) }) });
  const published = await exports.getRoadmap();
  for (const [id, number] of [["azure-policy-built-ins", 41], ["public-preview-portal-ux", 53], ["contextual-ui-feedback", 62], ["stable-outbound-ip-addresses", 64], ["builder-docs-mcp", 58]]) {
    const retained = items.find(item => item.id === id);
    assert.equal(retained.number, number);
    assert.equal(retained.draft, true);
    assert.ok(!published.some(item => item.id === id));
    assert.equal(exports.roadmapDiscussionKey(id), `/roadmap/${id}.html`);
  }
});
test("new customer scopes are distinct, bounded, and do not publish internal-only planning or launch promises", () => {
  for (const [index, id] of permanentIds.slice(48, 54).entries()) {
    const item = items.find(item => item.id === id);
    assert.equal(item.number, 49 + index);
    if (id === "managed-connector-integration") continue;
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.workflow, ["next-production-region-batch", "vscode-extension"].includes(id) ? "In progress" : "Backlog");
    assert.equal(item.provisional, false);
    assert.equal(item.completedDate, undefined);
    assert.equal(item.publicLink, undefined);
    assert.match(item.rationale, /confirmed[\s\S]*November 10, 2026/);
    assert.doesNotMatch(JSON.stringify({ title: item.title, summary: item.summary, description: item.description }), /Ignite|Marketplace|Build GA|\bQ[1-4]\b|Commitment|\/issues\/|\b20\d\d-\d\d-\d\d\b/);
  }
  assert.match(items.find(item => item.id === "next-production-region-batch").description, /next regions[\s\S]*remain to be confirmed[\s\S]*No region list, launch date, or production-workload support is promised/);
  assert.match(items.find(item => item.id === "public-preview-portal-ux").description, /existing portal remains a separate available private-preview capability[\s\S]*does not open public-preview access/);
  assert.match(items.find(item => item.id === "vscode-extension").description, /separate from the dedicated Builder CLI and the GitHub Copilot app canvas/);
  assert.ok(items.every(item => !/privacy|first-party-onboarding/i.test(item.id)));
});

test("managed connectors retain bounded setup requirements and RayFin remains unavailable", () => {
  const connectors = items.find(item => item.id === "managed-connector-integration");
  assert.equal(connectors.number, 52);
  assert.match(connectors.description, /Builder Connections integrates supported Azure managed connectors/);
  assert.match(connectors.description, /Connector Namespace, connection, identity policies, and owner consent separately/);
  assert.match(connectors.description, /does not create external services or connections automatically/);
  assert.match(connectors.description, /does not guarantee availability of particular CLI commands or turnkey provisioning/);
  assert.match(connectors.rationale, /Shipped \/ Private preview[\s\S]*Public preview availability is staged/);
  assert.equal(connectors.completedDate, undefined);
  const rayfin = items.find(item => item.id === "rayfin-integration");
  assert.equal(rayfin.number, 65);
  assert.match(rayfin.description, /workflow and app-host and authentication contract remain to be agreed/);
  assert.match(rayfin.description, /explicitly supported audience and authorization contract/);
  assert.equal(rayfin.workflow, "In progress");
  assert.equal(rayfin.availability, "Not yet available");
  assert.equal(rayfin.completedDate, undefined);
});

test("resilience and stack scopes remain bounded and the docs MCP server stays withdrawn as closed and not planned", () => {
  for (const [index, id] of permanentIds.slice(54, 57).entries()) {
    const item = items.find(item => item.id === id);
    assert.equal(item.number, 55 + index);
    assert.equal(item.workflow, id === "stack-management" ? "In progress" : "Backlog");
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.provisional, false);
    assert.equal(item.completedDate, undefined);
    assert.equal(item.publicLink, undefined);
    assert.match(item.rationale, /confirmed[\s\S]*November 11, 2026/);
    assert.doesNotMatch(JSON.stringify(item, (key, value) => key === "estimatedQuarter" ? undefined : value), /https?:\/\/|\/issues\/|\bQ[1-4]\b|Commitment|Ignite|Marketplace|\b[a-f0-9]{40}\b/);
  }
  const stack = items.find(item => item.id === "stack-management");
  assert.match(stack.description, /supported operations, and lifecycle behavior remain to be defined and qualified/);
  assert.match(stack.description, /does not promise a particular resource model/);
  const zones = items.find(item => item.id === "zone-redundancy");
  assert.match(zones.description, /does not promise automatic failover, a particular architecture, or an availability SLA/);
  const regions = items.find(item => item.id === "multi-region-resilience");
  assert.match(regions.description, /regional expansion alone does not provide multi-region resilience/);
  assert.match(regions.description, /does not promise active-active operation, automatic failover, data replication, recovery targets, or an availability SLA/);
  const mcp = items.find(item => item.id === "builder-docs-mcp");
  assert.equal(mcp.number, 58);
  assert.equal(mcp.draft, true);
  assert.equal(mcp.workflow, "Closed");
  assert.equal(mcp.closedReason, "Not planned");
  assert.equal(mcp.availability, "Not yet available");
  assert.equal(mcp.completedDate, undefined);
  assert.equal(mcp.publicLink, undefined);
  const mcpProse = `${mcp.summary} ${mcp.description} ${mcp.rationale}`;
  assert.match(mcpProse, /closed as not planned/i);
  assert.match(mcp.description, /separate from MCP server authorization/);
  assert.match(mcp.rationale, /not made available to customers/);
  assert.doesNotMatch(mcpProse, /\bShipped\b|is not available today|\/issues\/|https?:\/\//i);
  assert.ok(items.every(item => !/privacy|first-party-onboarding|internal-automation/i.test(item.id)));
});

test("current-state additions are bounded, undated and unavailable without exposing internal planning", () => {
  for (const [index, id] of permanentIds.slice(58, 64).entries()) {
    const item = items.find(item => item.id === id);
    assert.equal(item.number, 59 + index);
    assert.equal(item.availability, id === "custom-stopped-app-pages" ? "Public preview" : "Not yet available");
    assert.equal(item.workflow, id === "custom-stopped-app-pages" ? "Done" : id === "create-and-connect-external-services" ? "In progress" : id === "stable-outbound-ip-addresses" ? "Closed" : "Backlog");
    assert.equal(item.completedDate, undefined);
    assert.equal(item.publicLink, undefined);
    if (id !== "stable-outbound-ip-addresses") assert.match(item.rationale, id === "custom-stopped-app-pages" ? /reviewed on November 17, 2026/ : /reviewed on November 16, 2026/);
    assert.doesNotMatch(JSON.stringify(item, (key, value) => key === "estimatedQuarter" ? undefined : value), /https?:\/\/|\/issues\/|\bQ[1-4]\b|Commitment|Blocked|\b[a-f0-9]{40}\b/);
  }
  const byId = new Map(items.map(item => [item.id, item]));
  assert.match(byId.get("create-and-connect-external-services").description, /distinct from the existing connection-settings baseline and from Azure managed-connector integration/);
  assert.match(byId.get("custom-error-pages").description, /not errors in the Builder portal[\s\S]*does not promise customization for every HTTP status code or resolve underlying runtime failures/);
  assert.match(byId.get("custom-stopped-app-pages").description, /separately from error-page customization[\s\S]*does not promise automatic resume or change app scaling or stop behavior/);
  assert.match(byId.get("custom-stopped-app-pages").rationale, /Completion date not recorded; this review date is not a completion or release date/);
  assert.match(byId.get("contextual-ui-feedback").description, /separate from public feature-request cards and voting[\s\S]*screenshots, session replay, or identity collection are not assumed/);
  assert.match(byId.get("builder-ui-accessibility-remediation").description, /does not claim that every product surface conforms[\s\S]*or that a certification has been achieved/);
  assert.equal(byId.get("next-production-region-batch").number, 49);
  for (const id of ["azure-policy-support", "azure-policy-built-ins", "azure-cli-integration", "azure-powershell-integration"]) {
    assert.equal(byId.get(id).workflow, "In progress");
    assert.equal(byId.get(id).availability, "Not yet available");
  }
});

test("the Azure Policy catalog alias is withdrawn from the public roadmap while its ID, number, and discussion key stay reserved", () => {
  const umbrella = items.find(item => item.id === "azure-policy-support");
  const catalog = items.find(item => item.id === "azure-policy-built-ins");
  assert.equal(umbrella.number, 36);
  assert.equal(umbrella.title, "Azure Policy support");
  assert.equal(umbrella.draft, undefined);
  assert.equal(umbrella.relatedItem, undefined);
  assert.doesNotMatch(umbrella.description, /roadmap #41/);
  assert.equal(catalog.number, 41);
  assert.equal(catalog.draft, true);
  assert.ok(!items.some(item => !item.draft && item.relatedItem === catalog.id));
  for (const item of [umbrella, catalog]) {
    assert.equal(item.workflow, "In progress");
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.completedDate, undefined);
  }
  assert.doesNotMatch(umbrella.title + umbrella.summary + umbrella.description, /legacy|deprecated|retired/i);
});

test("Next.js App Router standalone has its own in-progress record without promoting generic hosting or onboarding", () => {
  const item = items.find(item => item.id === "nextjs-app-router-standalone");
  assert.equal(item.number, 48);
  assert.equal(item.workflow, "In progress");
  assert.equal(item.availability, "Not yet available");
  assert.equal(item.provisional, false);
  assert.equal(item.completedDate, undefined);
  assert.equal(item.draft, undefined);
  assert.equal(item.publicLink, "https://github.com/AzureAppService/app-service-builder-nextjs");
  assert.match(item.rationale, /confirmed[\s\S]*November 5, 2026/);
  assert.match(item.rationale, /hosted Server Actions remain unresolved and broader qualification is pending/);
  assert.match(item.rationale, /No public delivery date or release commitment is approved/);
  assert.match(item.description, /Next\.js App Router apps running as Node\.js standalone output, separate from generic static-plus-HTTP hosting and generated-configuration onboarding/);
  const fullStack = items.find(item => item.id === "full-stack-deployment");
  assert.equal(fullStack.workflow, "Done");
  assert.equal(fullStack.availability, "Public preview");
  assert.doesNotMatch(fullStack.description, /Next\.js/);
  const onboarding = items.find(item => item.id === "guided-setup");
  assert.equal(onboarding.workflow, "In progress");
  assert.equal(onboarding.availability, "Public preview");
  assert.match(onboarding.description, /not no-YAML setup or a supported Next\.js workflow/);
});

test("Next.js evidence reflects merged assets and bounded hosted qualification without claiming official support", () => {
  const item = items.find(item => item.id === "nextjs-app-router-standalone");
  assert.match(item.description, /canonical sample now includes the merged standalone asset-packaging correction[\s\S]*Next\.js 16\.4\.4 with React and React DOM 19\.3\.1/);
  assert.match(item.description, /separate bounded authenticated ARM ZIP experiment in westus2 used build Node\.js 24\.20\.0 and serving Node\.js 24\.22\.1/);
  assert.match(item.description, /request-time SSR, dynamic App Router routes, GET handlers, hydration and client navigation, JS\/CSS and public PNG assets, decoded optimized PNG\/WebP images, redirects, not-found responses, and one proxy matcher/);
  assert.match(item.description, /Code update, captured build\/runtime configuration, retained-artifact redeployment, and rollback to the original retained version also passed within that experiment/);
  assert.match(item.description, /Real authenticated Server Action POSTs still returned HTTP 500 in every phase/);
  assert.match(item.description, /newer evidence is separate from the earlier sample trial[\s\S]*does not qualify unrestricted lifecycle or framework behavior/);
  assert.match(item.description, /earlier diagnostic observed[\s\S]*mismatch, but request headers and cause were not newly captured/);
  assert.match(item.description, /November 13 triage identified the historical Server Action failures as occurring in West US 2 Production; the proxy image and responsible hop remain unverified/);
  assert.doesNotMatch(item.description, /serving ring[\s\S]*unverified/);
  assert.match(item.description, /No origin-check exception or platform fix is included/);
  assert.match(item.description, /ARM ZIP deployment does not validate GitHub source acquisition or push workflows/);
  assert.match(item.description, /Runtime and ingress ownership, an exact version\/feature\/region support contract, a Server Actions fix or explicitly approved scope exclusion, dependency-advisory triage, and a maintained requalification gate remain outstanding/);
  assert.match(item.description, /Restart\/crash recovery, Pages Router, static export, ISR\/revalidation, streaming\/cache guarantees, Edge Runtime, custom servers, general proxy behavior, other regions and versions, and production workloads remain unqualified/);
  assert.match(item.description, /Local CI alone does not establish cloud support[\s\S]*partially qualified, not official support[\s\S]*current not-ready guidance/);
  assert.doesNotMatch(item.description, /under review|not released in the canonical sample|16\.3\.7|19\.2\.8/);
  assert.doesNotMatch(JSON.stringify(item), /builderapps\.dev|\/subscriptions\/|\/resourceGroups\/|\b(?:dep|ver)_|\b[a-f0-9]{40}\b|\b[a-f0-9]{64}\b|1060516640|seligj95|session-state|\/Users\//i);
});

test("November 4 detail confirmations retain original completion dates and private-preview boundaries", () => {
  const ids = [
    "github-repositories", "guided-setup", "builder-portal", "azure-resources", "runtime-logs",
    "github-sign-in", "entra-sign-in", "service-connections", "managed-identity",
    "runtime-log-export", "azure-activity-logs", "azure-policy-support",
  ];
  for (const id of ids) {
    const item = items.find(item => item.id === id);
    assert.match(item.rationale, /reconfirmed[\s\S]*November 4, 2026/, id);
    if (["runtime-logs", "service-connections"].includes(id)) {
      assert.equal(item.completedDate, undefined);
      assert.match(item.rationale, /this review date is not a completion or release date/);
    } else if (item.workflow === "Done") {
      assert.equal(item.completedDate, ["github-repositories", "builder-portal"].includes(id) ? "2026-10-12"
        : id === "azure-resources" ? "2026-11-09" : "2026-10-31", id);
      assert.match(item.rationale, /not (?:its |the )?original release date/, id);
    }
    if (item.availability === "Public preview") {
      assert.match(item.rationale + item.description, /development and test workloads, not production/, id);
    }
  }
});

test("GitHub Actions has confirmed scope, in-progress status, and not-yet-available access", () => {
  const item = items.find(item => item.id === "github-actions");
  assert.equal(item.workflow, "In progress");
  assert.equal(item.availability, "Not yet available");
  assert.equal(item.provisional, false);
  assert.equal(item.completedDate, undefined);
  assert.match(item.description, /ZIP source deployment[\s\S]*does not complete this GitHub Actions integration/);
  assert.match(item.description, /Coming soon/);
});

test("review notices depend on provisional items, not availability or work status", async () => {
  const page = await read("src/pages/roadmap.astro");
  assert.match(page, /items\.some\(\(\{ data \}\) => data\.provisional\) && <aside class="roadmap-review"/);
  const details = await read("src/components/RoadmapDetails.astro");
  assert.match(details, /item\.data\.provisional && <aside class="roadmap-review"/);
});

test("source-aligned scope distinguishes bounded preview onboarding, unfinished safeguards, and shared authentication", () => {
  const byId = new Map(items.map(item => [item.id, item]));
  assert.equal(byId.get("guided-setup").title, "Set up an app without hand-writing builder.yaml");
  const onboarding = byId.get("guided-setup");
  assert.equal(onboarding.number, 7);
  assert.equal(onboarding.workflow, "In progress");
  assert.equal(onboarding.availability, "Public preview");
  assert.equal(onboarding.completedDate, undefined);
  assert.match(onboarding.description, /supported GitHub repositories without builder\.yaml, then review it in Settings/);
  assert.match(onboarding.description, /Explicit manifests remain authoritative; ambiguous repository shapes fail/);
  assert.match(onboarding.description, /safeguards and end-to-end shared-preview qualification remain unfinished/);
  assert.match(onboarding.description, /not a new hosted qualification result or completion/);
  assert.match(onboarding.rationale, /supersedes earlier unavailable-channel statements below, not the unfinished/);
  assert.match(onboarding.rationale, /review date is not a completion or release date/);
  assert.match(byId.get("guided-setup").description, /Current templates and quickstarts still include builder\.yaml/);
  assert.match(byId.get("guided-setup").description, /Planned review and commit of the exact generated builder\.yaml[\s\S]*repository ownership, source revision, and an existing file/);
  assert.doesNotMatch(onboarding.description, /not ready for use|not part of the released onboarding experience/);
  assert.equal(byId.get("github-copilot").title, "GitHub Copilot app canvas");
  assert.equal(byId.get("azure-resources").title, "ARM support");
  assert.match(byId.get("application-secrets").description, /inline\/read-only/);
  for (const id of ["github-sign-in", "entra-sign-in"]) {
    assert.equal(byId.get(id).workflow, "Done");
    assert.equal(byId.get(id).availability, "Public preview");
    assert.match(byId.get(id).rationale, /shared built-in application authentication/);
    assert.match(byId.get(id).description, /managed[\s\S]*your own/i);
    assert.match(byId.get(id).description, /optional or required/i);
    assert.match(byId.get(id).description, /visitors[\s\S]*Portal[\s\S]*source authorization/);
    assert.match(byId.get(id).description, /not (?:qualify )?every/);
    assert.match(byId.get(id).description, /Portal Access step[\s\S]*before the first deployment/);
    assert.match(byId.get(id).description, /Creation access setup can be skipped and configured later/);
    assert.match(byId.get(id).description, /does not assert required sign-in by default for every new app/);
    assert.match(byId.get(id).description, /Authentication page[\s\S]*provider setup, optional or required sign-in, access rules, Save, and Test sign-in/);
  }
  assert.match(byId.get("entra-sign-in").description, /Microsoft tenant sign-in preset/);
  const evaluation = byId.get("key-vault-secrets");
  assert.equal(evaluation.title, "Azure Key Vault references");
  assert.match(evaluation.summary, /^Investigate whether /);
  assert.match(evaluation.description, /not a commitment/);
  assert.equal(evaluation.workflow, "Backlog");
  assert.equal(evaluation.availability, "Not yet available");
  assert.equal(evaluation.provisional, false);
  assert.notEqual(byId.get("enterprise-managed-users").draft, true);
});

test("creation access and GitHub source recovery do not claim new universal sign-in defaults", () => {
  const portal = items.find(item => item.id === "builder-portal");
  assert.match(portal.description, /Access step[\s\S]*managed identity and visitor authentication before the first deployment[\s\S]*opt-in Microsoft tenant sign-in preset/);
  assert.match(portal.description, /Leave both access choices off to skip/);
  assert.match(portal.description, /sign-in is not asserted as required by default for every new app/);
  const source = items.find(item => item.id === "github-repositories");
  assert.match(source.description, /GitHub account authorization and GitHub App access[\s\S]*separate requirements/);
  assert.match(source.description, /restore your saved GitHub connection after a reload[\s\S]*Change account/);
  assert.match(source.description, /full inventory[\s\S]*refreshing installation access preserves the selected repository and branch/);
  assert.match(source.description, /Changing the creation region preserves GitHub source and template selections/);
  assert.match(source.description, /Pushes to the connected branch deploy automatically by default; you can turn automatic deployments off in Deployment Settings/);
  assert.doesNotMatch(source.description, /does not enable automatic deployment|use explicit deployment in this preview/);
});

test("ARM template support keeps type and what-if limits separate from builds and runtime activation", () => {
  const item = items.find(item => item.id === "azure-resources");
  assert.match(item.description, /ARM JSON and JSON emitted by Bicep have been validated[\s\S]*provisioning and configuration updates/);
  assert.match(item.description, /Resource provisioning is separate from source authorization, building a version, and activating a deployment/);
  assert.match(item.description, /BCP081[\s\S]*types are unavailable[\s\S]*does not establish strong typing or property-schema validation/);
  assert.match(item.description, /what-if[\s\S]*computed or omitted fields[\s\S]*readback/);
  assert.match(item.description, /does not qualify every infrastructure tool/);
  assert.equal(item.publicLink, "https://builder.appservice.azure.com/docs/guides/provision-with-templates/");
});

test("app managed identity supports creation setup and identity-only retained-output redeployment", () => {
  const identity = items.find(item => item.id === "managed-identity");
  assert.match(identity.description, /system-assigned identity, user-assigned identities, or both/);
  assert.match(identity.description, /User-assigned-only app identity is supported; a system-assigned companion is not required/);
  assert.match(identity.description, /Portal Access step at app creation[\s\S]*Identity page[\s\S]*ARM/);
  assert.match(identity.description, /Portal can create a user-assigned identity/);
  assert.match(identity.description, /Portal Save and deploy[\s\S]*running app when deployment succeeds/);
  assert.match(identity.description, /identity-only update can redeploy retained build output without rebuilding source/);
  assert.match(identity.description, /without usable retained output a first deployment is still required/);
  assert.match(identity.description, /AZURE_CLIENT_ID[\s\S]*only when you select it/);
  assert.match(identity.description, /roles or data permissions[\s\S]*firewall/);
  assert.match(identity.description, /Changing app variables requests a new source build rather than an identity-only redeployment/);
  assert.match(identity.description, /does not qualify every runtime, credential path, service, or tenant combination/);
  assert.doesNotMatch(identity.description, /export has a separate current requirement for a system-assigned/);
});

test("runtime log export selects an attached UAMI without requiring a system-assigned companion", () => {
  const logs = items.find(item => item.id === "runtime-log-export");
  assert.match(logs.description, /environment enables runtime log export/);
  assert.match(logs.description, /stdout\/stderr[\s\S]*Log Analytics[\s\S]*Data Collection Endpoint \(DCE\)[\s\S]*Data Collection Rule \(DCR\)/);
  assert.match(logs.description, /Customers provision[\s\S]*Monitoring Metrics Publisher[\s\S]*on the DCR[\s\S]*verify/);
  assert.match(logs.description, /custom table/);
  assert.match(logs.description, /Selecting an attached user-assigned identity with identityResourceId supports user-assigned-only export; a system-assigned companion is not required/);
  assert.match(logs.description, /Without identityResourceId, a system-assigned app identity is required/);
  assert.doesNotMatch(logs.description, /requires a system-assigned app identity to remain enabled|even when selecting an attached/);
  assert.match(logs.description, /destination network requirements/);
  assert.match(logs.description, /ARM-only, with no Portal form or Builder CLI command/);
  assert.match(logs.description, /not live Portal log streaming[\s\S]*automatic provisioning/);
  assert.match(logs.description, /accepted configuration update does not prove ingestion/);
  assert.match(logs.rationale, /does not establish a new end-to-end export qualification/);
});

test("accepted runtime logs expose bounded replica-aware inspection without claiming lossless output or exact-build qualification", () => {
  const live = items.find(item => item.id === "runtime-logs");
  assert.equal(live.number, 15);
  assert.equal(live.workflow, "Done");
  assert.equal(live.availability, "Public preview");
  assert.equal(live.completedDate, undefined);
  assert.match(live.description, /bounded CLI snapshots and following output from a selected replica, plus Portal runtime-log streaming/);
  assert.match(live.description, /Snapshots can select one or all replicas[\s\S]*one replica, not all replicas or JSON, for up to ten minutes and may end sooner[\s\S]*Portal streams up to five instances/);
  assert.match(live.description, /following or reconnecting may miss or repeat lines and is not a lossless, complete log history or durable log store/);
  assert.match(live.description, /does not establish distinct stdout\/stderr attribution, complete process-output capture, or qualification of a particular deployed build/);
  assert.match(live.description, /separate available roadmap item/);
  assert.match(live.rationale, /Completion date not recorded; this review date is not a completion or release date/);
  assert.match(live.rationale, /further qualification remains open/);
  assert.match(live.rationale, /not a new independent hosted test/);
  assert.match(live.rationale, /supersedes earlier planned\/unavailable statements/);
  assert.doesNotMatch(live.description, /\bbuilder\s+app\s+/);
});

test("Connections ships a bounded Public preview baseline without claiming GA, a completion date or remaining enhancements", () => {
  const item = items.find(item => item.id === "service-connections");
  assert.equal(item.number, 22);
  assert.equal(item.title, "Built-in connections experience");
  assert.equal(item.workflow, "Done");
  assert.equal(item.availability, "Public preview");
  assert.equal(item.completedDate, undefined);
  assert.equal(item.estimatedQuarter, undefined);
  assert.match(item.summary, /shipped as a bounded Public preview baseline/);
  assert.match(item.description, /runtime-only application settings, has shipped in Public preview\. Shipped describes this bounded baseline only; it is not general availability/);
  assert.match(item.rationale, /^Reviewed status alignment on 2026-12-03: Shipped \/ Public preview[\s\S]*Completion date not recorded; this review date is not a completion or release date/);
  assert.doesNotMatch(`${item.summary} ${item.description}`, /mostly delivered|remain in progress|\bGA\b|generally available|enhancement/i);
  assert.match(item.description, /Azure Blob Storage, Foundry inference, and PostgreSQL with system-assigned and user-assigned identities/);
  assert.match(item.description, /bounded named-connection Application Insights ingestion/);
  assert.match(item.description, /eleven enabled profiles[\s\S]*successful save does not establish qualified service operations/);
  assert.match(item.description, /Additional services, proper Preview-environment support, and retained-version, lifecycle, authorization, diagnostics, protected-credential, and released CLI qualification are not part of this shipped baseline and are not promised here/);
  assert.match(item.description, /does not qualify production workloads, every operation, or an SLA/);
  assert.match(item.description, /still require explicit setup; there is no automatic provisioning or universal permission grant/);
  assert.match(item.description, /released-package qualification is not assumed/);
  assert.match(item.description, /Static browser frontends do not receive server-side values/);
  assert.match(item.description, /does not mean Builder provisions or operates a built-in database, cache, or storage service/);
  assert.match(item.rationale, /supersedes earlier unavailable-baseline statements below only for the accepted bounded scope/);
  assert.match(item.rationale, /not a completion or release date/);
  assert.match(item.rationale, /not mark the remaining work complete or assert a fresh independent hosted test/);
  assert.doesNotMatch(item.description, /planned work under qualification, not an available customer workflow/);
});

test("HTTP-demand scaling and explicit sleeping keep their independent limits and risks", () => {
  const http = items.find(item => item.id === "http-autoscaling");
  assert.match(http.description, /positive minimum[\s\S]*maximum greater/);
  assert.match(http.description, /independently of CPU and memory targets[\s\S]*does not require scale-to-zero or sleeping/);
  assert.match(http.description, /service manages[\s\S]*100 requests\/sec[\s\S]*no customer request-rate setting/);
  assert.match(http.description, /not a traffic quota or capacity guarantee/);
  const sleep = items.find(item => item.id === "scale-to-zero");
  assert.equal(sleep.workflow, "Done");
  assert.equal(sleep.availability, "Public preview");
  assert.equal(sleep.completedDate, "2026-11-09");
  assert.match(sleep.rationale, /Completion reconfirmed on November 17, 2026: Shipped \/ Public preview/);
  assert.match(sleep.description, /image-backed[\s\S]*minimum replica count to zero/);
  assert.match(sleep.description, /automatically enables the required HTTP activity rule/);
  assert.match(sleep.description, /five to six minutes[\s\S]*next request waits/);
  assert.match(sleep.description, /provider-owned and not configurable/);
  assert.match(sleep.description, /Active requests, streams, and background work can be interrupted/);
  assert.match(sleep.description, /no in-memory state preservation or shared-storage or persistence guarantee/);
  assert.match(sleep.description, /Existing defaults remain warm unless you opt in/);
});

test("ZIP delivery and template forking do not promote unfinished workflow or manifest generation", () => {
  const zip = items.find(item => item.id === "zip-source-deployment");
  assert.match(zip.description, /compatible Builder CLI or the API[\s\S]*builder\.yaml at the archive root/);
  assert.match(zip.description, /Portal ZIP deployment is not available/);
  assert.match(zip.description, /does not deliver a first-class GitHub Actions integration/);
  const template = items.find(item => item.id === "portal-templates");
  assert.match(template.description, /Fork and continue[\s\S]*GitHub fork/);
  assert.match(template.description, /Templates include builder\.yaml[\s\S]*not no-YAML manifest generation/);
  assert.equal(items.find(item => item.id === "github-actions").availability, "Not yet available");
  assert.equal(items.find(item => item.id === "guided-setup").availability, "Public preview");
});

test("new planned integrations remain unavailable without public ETAs or investigation-only completion", () => {
  for (const id of ["azure-cli-integration", "azure-cli-native-commands", "azure-powershell-integration", "postgres-db-primitive", "azure-activity-logs"]) {
    const item = items.find(item => item.id === id);
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.completedDate, undefined);
    assert.match(item.rationale, /no public delivery date/i);
    assert.match(item.rationale, /release commitment/);
  }
  assert.match(items.find(item => item.id === "azure-cli-integration").description, /distinct from the dedicated Builder CLI[\s\S]*generic ARM requests/);
  assert.match(items.find(item => item.id === "azure-powershell-integration").description, /distinct from running Builder CLI commands[\s\S]*generic ARM requests/);
  assert.match(items.find(item => item.id === "postgres-db-primitive").description, /distinct from app code connecting to a customer-owned PostgreSQL database[\s\S]*does not currently provide a shipped managed-database capability/);
  const activity = items.find(item => item.id === "azure-activity-logs");
  assert.equal(activity.workflow, "Backlog");
  assert.match(activity.description, /control-plane changes[\s\S]*separate from application stdout\/stderr/);
  assert.match(activity.description, /already records sampled Builder ARM resource create, update, delete, and policy-denial events/);
  assert.match(activity.description, /delayed arrival[\s\S]*verify the events you need before relying on them as an audit control/);
  assert.match(activity.description, /do not prove a healthy deployment or serving endpoint[\s\S]*not a complete history of source builds, internal activation steps, or application requests/);
  assert.match(activity.description, /Comprehensive audit and lifecycle coverage remain under definition and qualification/);
  assert.equal(activity.publicLink, "https://builder.appservice.azure.com/docs/guides/logging-and-monitoring/#review-resource-management-activity");
});

test("Azure CLI extension and later native commands are tracked separately without changing readiness", () => {
  const extension = items.find(item => item.id === "azure-cli-integration");
  const native = items.find(item => item.id === "azure-cli-native-commands");
  assert.equal(extension.number, 32);
  assert.equal(extension.title, "Azure CLI extension");
  assert.match(extension.summary, /Azure CLI extension as the initial Azure CLI delivery/);
  assert.match(extension.description, /Initial delivery is planned as an Azure CLI extension/);
  assert.match(extension.description, /Native built-in Azure CLI commands are a later capability tracked separately; completing the extension does not complete that native-command work/);
  assert.match(extension.description, /Extension packaging, the command set, authentication experience, and supported operations still need definition and qualification/);
  assert.match(extension.description, /Azure CLI extension is not available today/);
  assert.match(extension.rationale, /clarified and separated[\s\S]*November 1, 2026/);
  assert.match(extension.rationale, /planned implementation approach, not an engineering start/);
  assert.equal(native.number, 42);
  assert.equal(native.title, "Move az CLI extension to core CLI");
  assert.match(native.summary, /native built-in Azure CLI commands as a later step after the initial extension/);
  assert.match(native.description, /follows the initial Azure CLI extension, which is tracked separately; shipping that extension does not complete this native-command capability/);
  assert.match(native.description, /Command names, supported operations, authentication, and the migration experience still need definition and qualification/);
  assert.match(native.description, /Native built-in Builder commands are not available today/);
  assert.match(native.rationale, /confirmed[\s\S]*November 1, 2026/);
  for (const item of [extension, native]) {
    assert.equal(item.workflow, item.id === "azure-cli-integration" ? "In progress" : "Backlog");
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.provisional, false);
    assert.equal(item.completedDate, undefined);
    assert.equal(item.draft, undefined);
    assert.equal(item.publicLink, undefined);
    assert.match(item.rationale, /not an engineering start/);
    assert.match(item.rationale, /Work has not started/);
    assert.match(item.rationale, /no public delivery date or release commitment is approved/);
  }
});

test("outbound VNet integration and private inbound endpoints are separate unavailable feature goals", () => {
  for (const [index, id] of ["vnet-integration", "private-endpoint-support"].entries()) {
    const item = items.find(item => item.id === id);
    assert.equal(item.number, 46 + index);
    assert.equal(item.workflow, id === "vnet-integration" ? "In progress" : "Backlog");
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.provisional, false);
    assert.equal(item.completedDate, undefined);
    assert.equal(item.draft, undefined);
    assert.equal(item.publicLink, undefined);
    assert.match(item.rationale, /confirmed[\s\S]*November 4, 2026/);
    assert.match(item.rationale, /Work has not started/);
    assert.match(item.rationale, /supported customer[\s\S]*capability, not investigation alone/);
    assert.match(item.rationale, /No public delivery date or release commitment is approved/);
    assert.match(item.description, /No SKU, pricing, or support guarantee has been selected/);
  }
  const outbound = items.find(item => item.id === "vnet-integration");
  assert.match(outbound.description, /connecting a Builder app outbound to dependencies in a customer-owned virtual network/);
  assert.match(outbound.description, /does not confirm an implemented or available customer capability/);
  assert.match(outbound.description, /Subnet selection, the integration model, DNS, routes, egress permissions, regional availability, and limits remain undefined/);
  assert.match(outbound.description, /Networking inside the Builder service does not establish a customer-configurable VNet integration/);
  assert.match(outbound.description, /separate from private inbound access/);
  const inbound = items.find(item => item.id === "private-endpoint-support");
  assert.match(inbound.description, /customer private endpoint and Private Link experience/);
  assert.match(inbound.description, /Endpoint placement, connection approval, DNS, public-access controls, regional availability, and limits remain undefined/);
  assert.match(inbound.description, /inbound access to the app, not outbound VNet integration or private access to Builder management endpoints/);
  assert.match(inbound.description, /does not promise automatic outbound integration/);
});

test("ephemeral PR previews reuse the existing in-progress record with lifecycle and intended stable URLs", () => {
  const item = items.find(item => item.id === "pull-request-previews");
  assert.equal(item.number, 25);
  assert.equal(item.title, "Ephemeral pull-request preview environments");
  assert.equal(item.workflow, "In progress");
  assert.equal(item.availability, "Private preview");
  assert.equal(item.estimatedQuarter, "2026-Q4");
  assert.equal(item.completedDate, undefined);
  assert.match(item.description, /temporary preview subresources[\s\S]*pull requests targeting an existing Builder app's tracked branch[\s\S]*without replacing the main app deployment/);
  assert.match(item.description, /creating, updating, and cleaning up previews with the pull-request lifecycle, with an intended stable URL for each preview/);
  assert.match(item.description, /broader creation, access, configuration, and cleanup contract remains under definition and qualification/);
  assert.match(item.description, /does not include arbitrary branch environments or persistent staging\/production grouping/);
  assert.match(item.description, /Ephemeral previews are in Private preview/);
  assert.doesNotMatch(item.description, /Ephemeral previews are not available today/);
  assert.match(item.rationale, /November 25, 2026: PM-approved availability classification is Private preview/);
  assert.match(item.rationale, /does not establish new qualification, scope, a release date, or implementation evidence/);
  assert.match(item.rationale, /October 12, 2026/);
  assert.match(item.rationale, /priority ahead of persistent-environment grouping clarified on November 2, 2026/);
  assert.match(item.rationale, /No preview release date is committed/);
  assert.doesNotMatch(JSON.stringify(item), /Ignite|\bdemo\b/i);
});

test("persistent environment grouping is a separate backlog goal without deployment-slot or resource-model commitments", () => {
  const item = items.find(item => item.id === "persistent-environment-grouping");
  assert.equal(item.number, 45);
  assert.equal(item.workflow, "Backlog");
  assert.equal(item.availability, "Not yet available");
  assert.equal(item.provisional, false);
  assert.equal(item.completedDate, undefined);
  assert.equal(item.draft, undefined);
  assert.equal(item.publicLink, undefined);
  assert.match(item.description, /separate, isolated persistent Builder apps[\s\S]*common app or repository view[\s\S]*staging and production[\s\S]*configuration and purpose/);
  assert.match(item.description, /separate from temporary pull-request previews/);
  assert.match(item.description, /exact UI and resource model remain undecided; a repository view may be sufficient, and no new Azure Resource Manager resource abstraction is committed/);
  assert.match(item.description, /does not promise deployment slots, platform-managed traffic splitting, automatic promotion, A\/B routing, or shared state between apps/);
  assert.match(item.description, /Environment labels do not establish production-workload qualification/);
  assert.match(item.description, /Persistent-environment grouping is not available today/);
  assert.match(item.rationale, /confirmed[\s\S]*November 2, 2026/);
  assert.match(item.rationale, /Work has not started/);
  assert.match(item.rationale, /Ephemeral pull-request previews are prioritized first/);
  assert.match(item.rationale, /No public delivery date or release commitment is approved/);
  assert.doesNotMatch(JSON.stringify(item), /Ignite|\bdemo\b/i);
});

test("migration tooling and hosted functions have separate confirmed backlog records without delivery claims", () => {
  for (const [index, id] of ["static-web-apps-migration", "hosted-functions"].entries()) {
    const item = items.find(item => item.id === id);
    assert.equal(item.number, 43 + index);
    assert.equal(item.workflow, "Backlog");
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.provisional, false);
    assert.equal(item.completedDate, undefined);
    assert.equal(item.draft, undefined);
    assert.equal(item.publicLink, undefined);
    assert.match(item.rationale, /confirmed[\s\S]*November 2, 2026/);
    assert.match(item.rationale, /Work has not started/);
    assert.match(item.rationale, /No public delivery date or release commitment is approved/);
  }
});

test("Static Web Apps migration tooling keeps assessment and validation goals without promising transfer coverage", () => {
  const item = items.find(item => item.id === "static-web-apps-migration");
  assert.equal(item.title, "Migration tooling for Static Web Apps to Builder");
  assert.match(item.description, /assess an existing Azure Static Web Apps app[\s\S]*move supported app code and configuration to Builder[\s\S]*compatibility gaps and manual steps[\s\S]*validate the destination app/);
  assert.match(item.description, /tool surface, supported app shapes, transfer scope, cutover, and rollback behavior remain undecided/);
  assert.match(item.description, /does not promise full feature parity, automatic transfer of authentication, custom domains, DNS, databases, or Functions, zero downtime, or destructive changes to the source app/);
  assert.match(item.description, /Coming soon does not establish available migration tooling or a shipped canvas migration path/);
  assert.match(item.description, /Migration tooling is not available today/);
});

test("hosted functions remain distinct from HTTP servers and manual Azure Functions resources", () => {
  const item = items.find(item => item.id === "hosted-functions");
  assert.match(item.description, /hosted functions associated with a Builder app[\s\S]*Azure Static Web Apps managed functions/);
  assert.match(item.description, /distinct from deploying backend APIs or full-stack HTTP server components and from manually provisioning external Azure Functions resources/);
  assert.match(item.description, /runtime, hosting and resource model, supported languages, triggers, bindings, routing, scaling, limits, costs, and lifecycle remain unselected/);
  assert.match(item.description, /does not promise exact Static Web Apps parity, automatic migration of Static Web Apps functions, support for background triggers, or a shipped Azure Functions integration/);
  assert.match(item.description, /Hosted functions are not available today/);
});

test("governance, diagnostics, storage, and billing additions have confirmed planning states without completion dates", () => {
  const ids = [
    "azure-policy-support", "defender-for-cloud-support", "application-insights-integration",
    "native-persistent-storage", "billing", "azure-policy-built-ins",
  ];
  for (const [index, id] of ids.entries()) {
    const item = items.find(item => item.id === id);
    assert.equal(item.number, 36 + index);
    assert.equal(item.workflow, ["azure-policy-support", "azure-policy-built-ins", "billing"].includes(id) ? "In progress" : "Backlog");
    assert.equal(item.availability, "Not yet available");
    assert.equal(item.provisional, false);
    assert.equal(item.completedDate, undefined);
    assert.equal(item.draft, id === "azure-policy-built-ins" ? true : undefined);
    assert.equal(item.publicLink, id === "azure-policy-support" ? "https://builder.appservice.azure.com/docs/guides/security/#govern-resource-metadata" : undefined);
    assert.match(item.rationale, id === "azure-policy-support" ? /reconfirmed[\s\S]*November 4, 2026/ : /confirmed[\s\S]*November 1, 2026/);
    assert.match(item.rationale, /no public delivery date/i);
    assert.match(item.rationale, /release commitment/);
    if (!["azure-policy-support", "billing"].includes(id)) assert.match(item.rationale, /Work has not started/);
  }
});

test("planned integrations retain undecided scope and do not imply existing capabilities deliver them", () => {
  const byId = new Map(items.map(item => [item.id, item]));
  const policy = byId.get("azure-policy-support");
  assert.match(policy.description, /Azure Policy's built-in Require a tag on resources policy can deny a Builder app resource update when its required tag is missing/);
  assert.match(policy.description, /limited resource-metadata enforcement is documented and has been observed/);
  assert.match(policy.description, /Broader service-specific policy coverage remains under qualification/);
  assert.match(policy.description, /does not establish broad compliance assurance or a shipped Builder-specific policy pack/);
  assert.match(policy.description, /Supported service-specific policies, resource aliases, policy effects, and configuration still need definition and qualification/);
  assert.match(policy.description, /required tags do not establish application-authentication policies or build approval gates/);
  assert.match(policy.rationale, /qualification beyond current narrow generic required-tag enforcement, not delivery of broader policy integration or a Builder-specific policy catalog/);
  const builtIns = byId.get("azure-policy-built-ins");
  assert.match(builtIns.description, /inventory and catalog of built-in Azure Policy definitions for Builder apps/);
  assert.match(builtIns.description, /built-in definitions, supported scenarios, effects, aliases, assignability, and documentation still need selection, delivery, and qualification/);
  assert.match(builtIns.description, /Validation of an existing generic required-tag policy[\s\S]*does not deliver this catalog/);
  assert.match(builtIns.description, /distinct sub-scope of the broader Azure Policy integration/);
  const defender = byId.get("defender-for-cloud-support");
  assert.match(defender.description, /security posture and protection[\s\S]*Microsoft Defender for Cloud/);
  assert.match(defender.description, /recommendations, assessments, protection capabilities, configuration, and licensing surface have not been decided/);
  const insights = byId.get("application-insights-integration");
  assert.match(insights.description, /telemetry and diagnostics[\s\S]*Azure Application Insights/);
  assert.match(insights.description, /Configuration, supported application stacks, collected data, identity requirements, and charges remain to be defined/);
  assert.match(insights.description, /separate from runtime log export, live Portal log streaming, and app resource metrics/);
  assert.match(insights.description, /No automatic instrumentation or shipped customer integration is implied/);
  const storage = byId.get("native-persistent-storage");
  assert.match(storage.description, /storage design, durability, sharing behavior, and resource model have not been selected/);
  assert.match(storage.description, /App-owned external stores, best-effort replica snapshots, and existing blob-backed static hosting do not establish delivery/);
  assert.match(storage.description, /does not promise arbitrary filesystem mounts or a persistence guarantee for current apps/);
  const billing = byId.get("billing");
  assert.match(billing.description, /defining and implementing Builder billing[\s\S]*billing-model study currently underway/);
  assert.match(billing.description, /billing model, usage meters, pricing, and transition experience remain undecided/);
  assert.match(billing.description, /does not mean charging has started; the existing preview offer remains unchanged/);
  assert.match(billing.description, /does not promise future free or paid terms/);
  assert.match(billing.rationale, /In progress records the active billing-model study, not live charging or a completed billing implementation/);
});

test("roadmap schema reserves history routes and validates supplied dates while allowing undated completion", async () => {
  const compiled = ts.transpileModule(await read("src/content.config.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  runInNewContext(compiled, { exports, require: (name) => {
    if (name === "astro:content") return { defineCollection: options => options };
    if (name === "astro/zod") return { z };
    if (name === "astro/loaders") return { glob() {}, file() {} };
    return { isAuthorId: () => true, isTopicId: () => true };
  } });
  const schema = exports.collections.roadmap.schema;
  for (const item of items) assert.equal(schema.safeParse(item).success, true, item.id);
  for (const override of [
    { id: "completed" }, { id: "../bad" }, { number: 0 }, { number: -1 }, { number: 1.5 },
    { number: undefined }, { number: Number.MAX_SAFE_INTEGER + 1 },
    { workflow: "Done", completedDate: "2026-02-30" },
    { workflow: "Approved" }, { workflow: "Under review" }, { availability: "Unknown" }, { publicLink: "http://example.com" },
    { workflow: "Closed" }, { workflow: "Closed", closedReason: "Not planned" }, { workflow: "Closed", draft: true },
    { workflow: "Closed", closedReason: "Completed", draft: true }, { closedReason: "Not planned" }, { closedReason: "Not planned", draft: true },
  ]) assert.equal(schema.safeParse({ ...items[0], ...override }).success, false);
  assert.equal(schema.safeParse({ ...items[0], workflow: "Done", completedDate: "2026-10-10", availability: "Private preview" }).success, true);
  assert.equal(schema.safeParse({ ...items[0], workflow: "Done", completedDate: undefined, availability: "Not yet available" }).success, true);
  assert.equal(items.filter(item => item.workflow === "Backlog").length, 33);
  assert.equal(schema.safeParse({ ...items[0], workflow: "Closed", closedReason: "Not planned", draft: true }).success, true);
  assert.ok(items.filter(item => !item.draft).every(item => ["Backlog", "In progress", "Done"].includes(item.workflow)));
  assert.deepEqual(items.filter(item => item.workflow === "Closed").map(item => [item.id, item.draft, item.closedReason]), [["builder-docs-mcp", true, "Not planned"], ["stable-outbound-ip-addresses", true, "Not planned"]]);
});

test("item numbers are stored identifiers and duplicates fail even when a duplicate is a draft", async () => {
  const source = ts.transpileModule(await read("src/lib/roadmap.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  let records = [
    { id: "later", data: { number: 21, title: "Z later", workflow: "Backlog" } },
    { id: "earlier", data: { number: 3, title: "A earlier", workflow: "Done" } },
  ];
  const exports = {};
  runInNewContext(source, { exports, require: () => ({ getCollection: async () => records }) });
  const result = await exports.getRoadmap();
  assert.deepEqual(Array.from(result, item => item.data.number), [3, 21]);
  records = [...records, { id: "duplicate", data: { number: 21, draft: true, title: "Duplicate" } }];
  await assert.rejects(exports.getRoadmap(), /Duplicate roadmap item number: 21/);
});
test("completion sorting depends on completion dates and stable IDs, not edits or release stage", async () => {
  const source = (await read("src/lib/roadmap.ts")).replace("import.meta", "({env:{}})");
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  runInNewContext(compiled, { exports, require: () => ({ getCollection: async () => [], sitePath: path => path }) });
  assert.equal(exports.roadmapUrl("custom-domains"), "/roadmap.html?item=custom-domains#feature-custom-domains");
  assert.equal(exports.roadmapDiscussionKey("custom-domains"), "/roadmap/custom-domains.html");
  const make = (id, completedDate, workflow = "Done") => ({ id, data: { completedDate, workflow, availability: "Private preview" } });
  const undated = { id: "undated", data: { workflow: "Done", availability: "Not yet available" } };
  const result = exports.completedItems([undated, make("z", "2026-10-08"), make("b", "2026-10-09"), make("a", "2026-10-09"), make("moved", "2026-10-10", "In progress")]);
  assert.deepEqual(Array.from(result, item => item.id), ["a", "b", "z", "undated"]);
  assert.match(await read("src/components/RoadmapHistoryRow.astro"), /item\.data\.completedDate\s*\?[\s\S]*Date not recorded/);
  assert.equal(exports.completionQuarter(make("q", "2026-03-31")), "Q1 2026");
  assert.equal(exports.completionQuarter(make("q", "2026-10-01")), "Q4 2026");
  assert.equal(exports.completionQuarter(make("q", "2026-10-01", "In progress")), undefined);
  assert.equal(exports.completionQuarter(undated), undefined);
  const groups = exports.completedGroups([undated, make("old", "2026-06-30"), make("new", "2026-11-09"), make("mid", "2026-10-01")]);
  assert.deepEqual(Array.from(groups, group => [group.label, Array.from(group.items, item => item.id)]),
    [["Q4 2026", ["new", "mid"]], ["Q2 2026", ["old"]], ["Completion date not recorded", ["undated"]]]);
});

test("public workflow labels show Done work as Shipped without changing the stored status", async () => {
  const source = ts.transpileModule(await read("src/lib/roadmap.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  runInNewContext(source, { exports, require: () => ({}) });
  assert.deepEqual(Array.from(exports.workflows, exports.workflowLabel), ["Backlog", "In progress", "Shipped"]);
  assert.deepEqual(Array.from(exports.workflows), ["Backlog", "In progress", "Done"]);
  const board = await read("src/pages/roadmap.astro");
  assert.match(board, /aria-label=\{workflowLabel\(workflow\)\}>/);
  assert.match(board, /<h2>\{workflowLabel\(workflow\)\} <span data-column-count>/);
  assert.match(await read("src/components/RoadmapDetails.astro"), /Work status: <strong>\{workflowLabel\(item\.data\.workflow\)\}<\/strong>/);
  assert.match(await read("src/pages/search-index.json.ts"), /tags: \[workflowLabel\(item\.data\.workflow\), item\.data\.availability\]/);
  for (const item of JSON.parse(await read("src/content/roadmap.json"))) {
    assert.doesNotMatch(`${item.title} ${item.summary} ${item.description} ${item.rationale}`, /\bDone\b/, item.id);
  }
});

test("estimated ETAs use calendar quarters independently of availability and are hidden for completed work", async () => {
  const source = ts.transpileModule(await read("src/lib/roadmap.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  runInNewContext(source, { exports, require: () => ({}) });
  const item = { data: { workflow: "In progress", availability: "Public preview", estimatedQuarter: "2027-Q2" } };
  assert.equal(exports.estimatedEta(item), "Q2 2027");
  assert.equal(exports.estimatedEta({ data: { ...item.data, workflow: "Done" } }), undefined);
  assert.equal(exports.estimatedEta({ data: { workflow: "Backlog" } }), undefined);
  for (const path of ["src/components/RoadmapCard.astro", "src/components/RoadmapDetails.astro"]) {
    const template = await read(path);
    assert.match(template, /ETA:/);
    assert.doesNotMatch(template, /Estimated ETA|subject to change/);
  }
  assert.match(await read("src/pages/roadmap.astro"), /ETAs use calendar-year quarters, are subject to change, and are not commitments/);
});

test("related roadmap scopes require existing public targets without changing discussion identity", async () => {
  const source = ts.transpileModule(await read("src/lib/roadmap.ts"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  let records = [
    { id: "umbrella", data: { number: 1, title: "Umbrella", relatedItem: "catalog" } },
    { id: "catalog", data: { number: 2, title: "Catalog", relatedItem: "umbrella" } },
  ];
  const exports = {};
  runInNewContext(source, { exports, require: () => ({ getCollection: async () => records }) });
  assert.equal((await exports.getRoadmap()).length, 2);
  assert.equal(exports.roadmapDiscussionKey("umbrella"), "/roadmap/umbrella.html");
  assert.equal(exports.roadmapDiscussionKey("catalog"), "/roadmap/catalog.html");
  for (const target of ["missing", "umbrella"]) {
    records[0].data.relatedItem = target;
    await assert.rejects(exports.getRoadmap(), /Invalid related public roadmap item/);
  }
  records[0].data.relatedItem = "catalog";
  records[1].data.draft = true;
  await assert.rejects(exports.getRoadmap(), /Invalid related public roadmap item/);
  const details = await read("src/components/RoadmapDetails.astro");
  assert.match(details, /roadmapUrl\(item\.data\.relatedItem\)/);
  assert.match(details, /retain their own discussion threads/);
});

function fixture(historyPage = false, { length = 14, search = "", pageSize = historyPage ? 15 : 0 } = {}) {
  const events = {};
  const input = { value: "", addEventListener: (type, fn) => { events[`input:${type}`] = fn; }, focus() {} };
  const select = { value: "", options: [{ value: "" }, { value: "GA" }], addEventListener: (type, fn) => { events[`select:${type}`] = fn; } };
  const form = { hidden: true, querySelector: selector => selector.startsWith("input") ? input : historyPage ? select : null, addEventListener: (type, fn) => { events[`form:${type}`] = fn; } };
  const result = {};
  const cards = Array.from({ length }, (_, i) => ({
    hidden: i >= 6, dataset: { title: i === 13 ? "Older unique feature" : "New feature", summary: "Testing", availability: i % 2 ? "GA" : "Private preview" },
  }));
  const groups = historyPage ? [cards.slice(0, 15), cards.slice(15)].map(members => ({ hidden: false, querySelectorAll: () => members })) : [];
  const count = {};
  const empty = {};
  const pagination = historyPage ? { hidden: true, links: [], replaceChildren(...links) { this.links = links; }, addEventListener: (type, fn) => { events[`pagination:${type}`] = fn; } } : null;
  const column = { dataset: historyPage ? { workflow: "Done", ...(pageSize ? { pageSize: String(pageSize) } : {}) } : { workflow: "Done", limit: "6" },
    querySelectorAll: selector => selector === "[data-completed-group]" ? groups : cards,
    querySelector: selector => selector === "[data-column-count]" ? count : empty };
  const root = { hasAttribute: () => historyPage,
    querySelector: selector => selector === "[data-roadmap-form]" ? form : selector === "[data-roadmap-pagination]" ? pagination : selector.startsWith("[data-roadmap-card]") ? null : result,
    querySelectorAll: () => [column] };
  const location = { search, href: `https://blog.example/roadmap/completed.html${search}` };
  const pushed = [];
  const exports = {};
  runInNewContext(searchSource, { exports });
  const document = { querySelector: () => root, createElement: () => ({ dataset: {}, attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } }) };
  const history = { replaceState: (_, __, url) => { location.href = String(url); location.search = new URL(url).search; },
    pushState: (_, __, url) => { pushed.push(String(url)); location.href = String(url); location.search = new URL(url).search; } };
  const MouseEvent = class {};
  const Element = class {};
  runInNewContext(compiled, { exports: {}, require: () => exports, document, location, URL, URLSearchParams, MouseEvent, Element, window: { history, addEventListener: (type, fn) => { events[`window:${type}`] = fn; } } });
  const click = page => {
    const link = { dataset: { page: String(page) } };
    const target = Object.assign(new Element(), { closest: () => link });
    let prevented = false;
    events["pagination:click"](Object.assign(new MouseEvent(), { button: 0, target, preventDefault() { prevented = true; } }));
    return prevented;
  };
  return { events, input, select, form, result, cards, groups, count, empty, pagination, location, pushed, click };
}

test("the board caps Done at six after filtering, exposes older matching completions, and clears filters", () => {
  const f = fixture();
  assert.equal(f.form.hidden, false);
  assert.equal(f.cards.filter(card => !card.hidden).length, 6);
  assert.match(f.result.textContent, /showing 6, with older completions in the full history/);
  assert.equal(f.count.textContent, "14");
  f.input.value = "older unique";
  f.events["input:input"]();
  assert.equal(f.cards.filter(card => !card.hidden).length, 1);
  assert.equal(f.cards[13].hidden, false);
  f.input.value = "does not exist";
  f.events["input:input"]();
  assert.equal(f.empty.hidden, false);
  f.events["form:reset"]({ preventDefault() {} });
  assert.equal(f.cards.filter(card => !card.hidden).length, 6);
  assert.equal(f.events["select:change"], undefined);
});

test("board cards are title-first and keep availability, summary, and engagement in details", async () => {
  const card = await read("src/components/RoadmapCard.astro");
  assert.match(card, /<h3><a href=\{roadmapUrl\(item\.id\)\}>\{item\.data\.title\}<\/a><\/h3>/);
  assert.match(card, /data-title=\{item\.data\.title\} data-summary=\{item\.data\.summary\} data-availability=/);
  assert.doesNotMatch(card, /availability-label|roadmap-item-number|ArticleEngagement|<p>\{item\.data\.summary\}/);
  const details = await read("src/components/RoadmapDetails.astro");
  assert.match(details, /Roadmap #\{item\.data\.number\}/);
  assert.match(details, /class="availability-label"/);
  assert.match(details, /<ArticleComments/);
  const page = await read("src/pages/roadmap.astro");
  assert.match(page, /View all \{done\.length\} completed/);
  assert.doesNotMatch(page, /Availability is shown separately/);
  assert.match(await read("src/lib/roadmap.ts"), /export const doneLimit = 6;/);
  const filters = await read("src/components/RoadmapFilters.astro");
  assert.match(filters, /\{history && <label>Availability<select/);
  assert.doesNotMatch(filters, /roadmap-legend/);
});

test("completed history filters across all items before paging, keeps the page in the URL, and resets on filter changes", () => {
  const f = fixture(true, { length: 34 });
  const visible = () => f.cards.flatMap((card, index) => card.hidden ? [] : [index]);
  assert.deepEqual(visible(), Array.from({ length: 15 }, (_, i) => i));
  assert.equal(f.result.textContent, "Showing 1\u201315 of 34 completed items.");
  assert.equal(f.pagination.hidden, false);
  assert.deepEqual(f.pagination.links.map(link => link.textContent), ["1", "2", "3", "Next"]);
  assert.equal(f.pagination.links[0].attributes["aria-current"], "page");
  assert.equal(f.pagination.links[3].href, "https://blog.example/roadmap/completed.html?page=2");
  assert.equal(f.groups[1].hidden, true, "Quarter groups without rows on the current page are hidden.");
  assert.equal(f.click(3), true);
  assert.deepEqual(f.pushed, ["https://blog.example/roadmap/completed.html?page=3"]);
  assert.deepEqual(visible(), [30, 31, 32, 33]);
  assert.equal(f.result.textContent, "Showing 31\u201334 of 34 completed items.");
  assert.deepEqual(f.pagination.links.map(link => link.textContent), ["Previous", "1", "2", "3"]);
  assert.equal(f.groups[0].hidden, true);
  f.select.value = "GA";
  f.events["select:change"]();
  assert.equal(new URL(f.location.href).searchParams.get("page"), null);
  assert.equal(new URL(f.location.href).searchParams.get("availability"), "GA");
  assert.deepEqual(visible(), Array.from({ length: 15 }, (_, i) => i * 2 + 1));
  assert.equal(f.result.textContent, "Showing 1\u201315 of 17 matching items (34 completed).");
  f.input.value = "does not exist";
  f.events["input:input"]();
  assert.equal(f.empty.hidden, false);
  assert.match(f.empty.textContent, /No completed items match your filters/);
  assert.equal(f.pagination.hidden, true);
  f.events["form:reset"]({ preventDefault() {} });
  assert.equal(visible().length, 15);
  assert.equal(f.empty.hidden, true);
});

test("completed history restores a deep-linked page, clamps invalid pages, and shows everything on one page", () => {
  const deep = fixture(true, { length: 34, search: "?page=2" });
  assert.equal(deep.cards.filter(card => !card.hidden).length, 15);
  assert.equal(deep.cards[15].hidden, false);
  assert.equal(deep.result.textContent, "Showing 16\u201330 of 34 completed items.");
  for (const page of ["99", "0", "abc"]) {
    const f = fixture(true, { length: 34, search: `?page=${page}` });
    assert.equal(f.cards[page === "99" ? 30 : 0].hidden, false, page);
  }
  const back = fixture(true, { length: 34 });
  back.location.search = "?page=2";
  back.events["window:popstate"]();
  assert.equal(back.cards[15].hidden, false);
  assert.equal(back.cards[0].hidden, true);
  const small = fixture(true);
  assert.equal(small.cards.filter(card => !card.hidden).length, 14);
  assert.equal(small.pagination.hidden, true);
  assert.equal(small.result.textContent, "Showing 1\u201314 of 14 completed items.");
});

test("completed work renders compact quarter-grouped rows with progressive pagination and feature panels", async () => {
  const page = await read("src/pages/roadmap/completed.astro");
  assert.match(page, /<section class="completed-group" data-completed-group>/);
  assert.match(page, /<ol class="completed-list" role="list">\{group\.items\.map\(\(item\) => <RoadmapHistoryRow item=\{item\}/);
  assert.match(page, /data-page-size=\{historyPageSize\}/);
  assert.match(page, /<nav class="roadmap-pagination" data-roadmap-pagination aria-label="Completed work pages" hidden><\/nav>/);
  assert.match(page, /<RoadmapFilters history/);
  assert.match(page, /<RoadmapPanel items=\{items\}/);
  assert.doesNotMatch(page, /completed-grid|history-count|<RoadmapCard|Availability is shown separately/);
  const row = await read("src/components/RoadmapHistoryRow.astro");
  for (const attribute of ["data-roadmap-card", "data-title", "data-summary", "data-availability", "data-workflow", "data-completed", "data-id"]) {
    assert.ok(row.includes(attribute), attribute);
  }
  assert.match(row, /<h3><a href=\{roadmapUrl\(item\.id\)\}>\{item\.data\.title\}<\/a><\/h3>/);
  assert.match(row, /<time datetime=\{item\.data\.completedDate\}/);
  assert.doesNotMatch(row, /availability-label|roadmap-item-number|ArticleEngagement|<p>\{item\.data\.summary\}/);
  assert.match(await read("src/lib/roadmap.ts"), /export const historyPageSize = 15;/);
  const styles = await read("src/styles/discovery.css");
  assert.match(styles, /\.completed-row \{ position: relative;/);
  assert.match(styles, /\.completed-row h3 a::after \{ content: ""; position: absolute; inset: 0; cursor: pointer;/);
  assert.match(styles, /\.completed-row:has\(h3 a:focus-visible\) \{ outline: 2px solid var\(--violet\)/);
  assert.match(styles, /\.roadmap-pagination a \{[^}]*min-width: 44px; min-height: 44px;/);
});

test("roadmap and completed work have explicit two-way view navigation", async () => {
  const views = await read("src/components/RoadmapViews.astro");
  assert.match(views, /<nav class="roadmap-views" aria-label="Roadmap views"/);
  assert.match(views, /href=\{sitePath\("\/roadmap\.html"\)\} aria-current=\{view === "all" \? "page" : undefined\}>All items/);
  assert.match(views, /href=\{sitePath\("\/roadmap\/completed\.html"\)\} aria-current=\{view === "completed" \? "page" : undefined\}>Completed work/);
  const board = await read("src/pages/roadmap.astro");
  const history = await read("src/pages/roadmap/completed.astro");
  assert.match(board, /<RoadmapViews view="all"/);
  assert.match(history, /<RoadmapViews view="completed"/);
});

test("homepage covers featured and recent rows, and search cannot publish drafts", async () => {
  const homepage = await read("src/pages/index.astro");
  assert.match(homepage, /!featured\.data\.draft &&[\s\S]*?<ArticleViews slug=\{featured\.slug\} readOnly/);
  assert.match(homepage, /<PostCard post=\{post\} variant="row" showViews/);
  const index = await read("src/pages/search-index.json.ts");
  assert.match(index, /filter\(\(post\) => !post\.data\.draft\)/);
  const roadmap = await read("src/lib/roadmap.ts");
  assert.match(roadmap, /!data\.draft/);
  assert.match(roadmap, /b\.data\.completedDate/);
  const detail = await read("src/components/RoadmapDetails.astro");
  assert.match(detail, /ArticleComments postPath=\{roadmapDiscussionKey\(item\.id\)\}/);
  const staging = await read("scripts/stage-api.mjs");
  assert.match(staging, /entry\.kind === "Roadmap"/);
  assert.match(staging, /match\[1\] === "completed"/);
  const panel = await read("src/components/RoadmapPanel.astro");
  assert.doesNotMatch(panel, /data-panel-permalink|Open feature page/);
  assert.match(panel, /<noscript>/);
  const favicon = await read("public/assets/brand/blog-book.svg");
  assert.doesNotMatch(favicon, /<image|href=/);
});
