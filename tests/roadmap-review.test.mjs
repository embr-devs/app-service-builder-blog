import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { applyReview, getDrift, runReview, validateExport } from "../scripts/roadmap-review.mjs";

const roadmap = [
  { id: "example-app", number: 1, title: "Customer wording", summary: "Curated summary",
    description: "Bounded scope", publicLink: "https://example.com/guide", relatedItem: "example-done", provisional: false,
    workflow: "In progress", availability: "Private preview", rationale: "Earlier qualification remains bounded." },
  { id: "example-done", number: 2, workflow: "Done", availability: "Private preview",
    completedDate: "2026-10-12", rationale: "Original review confirmation, not a release date." },
  { id: "example-draft", number: 3, draft: true, workflow: "Backlog", availability: "Not yet available" },
];
const snapshot = () => ({ schemaVersion: 1, items: [
  { stableId: "example-app", workflow: "Done", availability: "PrivatePreview" },
  { stableId: "example-done", workflow: "Done", availability: "PrivatePreview" },
] });

test("committed reviewed snapshot matches all 75 public records and rejects retained nonpublic identities", async () => {
  const content = JSON.parse(await readFile(new URL("../src/content/roadmap.json", import.meta.url), "utf8"));
  const value = JSON.parse(await readFile(new URL("../docs/roadmap-reviewed-export.json", import.meta.url), "utf8"));
  assert.deepEqual(getDrift(value, content), []);
  assert.equal(value.schemaVersion, 3);
  assert.equal(value.items.length, 75);
  const titles = new Map(content.map(item => [item.id, item.title]));
  assert.ok(value.items.every(item => Object.keys(item)[1] === "title" && item.title === titles.get(item.stableId)));
  assert.equal(value.items.find(item => item.stableId === "github-enterprise-cloud").title, "GitHub Enterprise Cloud (ghe.com) support");
  assert.equal(value.items.find(item => item.stableId === "portal-connector-setup").title, "First class Managed Connector support in the portal");
  for (const item of value.items) delete item.title;
  value.schemaVersion = 2;
  assert.deepEqual(getDrift(value, content), []);
  assert.deepEqual(["Done", "InProgress", "Backlog"].map(workflow =>
    value.items.filter(item => item.workflow === workflow).length), [24, 20, 31]);
  assert.deepEqual(["PrivatePreview", "NotYetAvailable", "PublicPreview", "GA"].map(availability =>
    value.items.filter(item => item.availability === availability).length), [1, 49, 25, 0]);
  assert.deepEqual(value.items.find(item => item.stableId === "pull-request-previews"),
    { stableId: "pull-request-previews", workflow: "InProgress", availability: "PrivatePreview", estimatedQuarter: "2026-Q4" });
  assert.deepEqual(value.items.find(item => item.stableId === "github-enterprise-cloud"),
    { stableId: "github-enterprise-cloud", workflow: "Backlog", availability: "NotYetAvailable", estimatedQuarter: "2027-Q2" });
  assert.deepEqual(value.items.find(item => item.stableId === "portal-connector-setup"),
    { stableId: "portal-connector-setup", workflow: "Backlog", availability: "NotYetAvailable", estimatedQuarter: "2027-Q1" });
  assert.deepEqual(value.items.find(item => item.stableId === "global-app-endpoint-edge-routing"),
    { stableId: "global-app-endpoint-edge-routing", workflow: "Backlog", availability: "NotYetAvailable", estimatedQuarter: "2027-Q1" });
  assert.deepEqual(value.items.find(item => item.stableId === "connection-reachability-access-validation"),
    { stableId: "connection-reachability-access-validation", workflow: "InProgress", availability: "NotYetAvailable", estimatedQuarter: "2027-Q1" });
  for (const stableId of ["configurable-health-checks", "multiple-backend-components", "built-in-managed-cache"]) {
    assert.deepEqual(value.items.find(item => item.stableId === stableId), { stableId, workflow: "Backlog", availability: "NotYetAvailable" });
  }
  assert.deepEqual(value.items.find(item => item.stableId === "service-level-agreement"),
    { stableId: "service-level-agreement", workflow: "Backlog", availability: "NotYetAvailable", estimatedQuarter: "2027-Q2" });
  assert.ok(value.items.every(item => !/sql|deployment-readiness|css|azure-devops/i.test(item.stableId)));
  assert.deepEqual(value.items.find(item => item.stableId === "inbound-access-restrictions"),
    { stableId: "inbound-access-restrictions", workflow: "Backlog", availability: "NotYetAvailable", estimatedQuarter: "2027-Q1" });
  for (const stableId of ["builtin-app-alerts", "deployment-linked-errors", "builtin-usage-analytics"]) {
    const { title, ...state } = value.items.find(item => item.stableId === stableId);
    assert.deepEqual(state, { stableId, workflow: "Backlog", availability: "NotYetAvailable" });
  }
  for (const stableId of ["route-based-sign-in-rules", "mcp-server-authorization"]) {
    assert.deepEqual(value.items.find(item => item.stableId === stableId),
      { stableId, workflow: "Backlog", availability: "NotYetAvailable", estimatedQuarter: "2027-Q1" });
  }
  const beforePortalConnectors = structuredClone(value);
  beforePortalConnectors.items = beforePortalConnectors.items.filter(item => item.stableId !== "portal-connector-setup");
  assert.throws(() => validateExport(beforePortalConnectors, content), /every public ID/);
  assert.deepEqual(value.items.find(item => item.stableId === "service-connections"),
    { stableId: "service-connections", workflow: "Done", availability: "PublicPreview" });
  assert.equal(content.find(item => item.id === "service-connections").completedDate, undefined);
  assert.deepEqual(value.items.find(item => item.stableId === "guided-setup"),
    { stableId: "guided-setup", workflow: "InProgress", availability: "PublicPreview", estimatedQuarter: "2026-Q4" });
  assert.equal(content.find(item => item.id === "guided-setup").completedDate, undefined);
  assert.deepEqual(value.items.find(item => item.stableId === "runtime-logs"),
    { stableId: "runtime-logs", workflow: "Done", availability: "PublicPreview" });
  assert.equal(content.find(item => item.id === "runtime-logs").completedDate, undefined);
  for (const stableId of ["azure-policy-built-ins", "public-preview-portal-ux", "contextual-ui-feedback", "stable-outbound-ip-addresses"]) {
    assert.equal(content.find(item => item.id === stableId).draft, true);
    assert.ok(!value.items.some(item => item.stableId === stableId));
    const restoring = structuredClone(value);
    restoring.items.push({ stableId, workflow: "Backlog", availability: "NotYetAvailable" });
    assert.throws(() => validateExport(restoring, content), /unknown or nonpublic/);
    assert.throws(() => applyReview(restoring, content, "2026-11-17"), /unknown or nonpublic/);
  }
  assert.deepEqual(value.items.find(item => item.stableId === "managed-connector-integration"),
    { stableId: "managed-connector-integration", workflow: "Done", availability: "PublicPreview" });
  assert.deepEqual(value.items.find(item => item.stableId === "rayfin-integration"),
    { stableId: "rayfin-integration", workflow: "InProgress", availability: "NotYetAvailable", estimatedQuarter: "2027-Q1" });
  assert.equal(content.find(item => item.id === "managed-connector-integration").completedDate, undefined);
  assert.deepEqual(value.items.find(item => item.stableId === "azure-resources"),
    { stableId: "azure-resources", workflow: "InProgress", availability: "NotYetAvailable", estimatedQuarter: "2026-Q4" });
  assert.deepEqual(value.items.find(item => item.stableId === "scale-to-zero"),
    { stableId: "scale-to-zero", workflow: "Done", availability: "PublicPreview" });
  assert.ok(value.items.every(item => !/privacy|first-party-onboarding|internal-automation/i.test(item.stableId)));
  assert.ok(!value.items.some(item => item.stableId === "builder-docs-mcp"));
  for (const stableId of ["stack-management", "zone-redundancy", "multi-region-resilience"]) {
    assert.deepEqual(value.items.find(item => item.stableId === stableId),
      { stableId, workflow: stableId === "stack-management" ? "InProgress" : "Backlog", availability: "NotYetAvailable",
        ...(stableId === "stack-management" ? { estimatedQuarter: "2027-Q1" } : {}) });
  }
  const outdated = structuredClone(value);
  outdated.items = outdated.items.filter(item => !["stack-management", "zone-redundancy", "multi-region-resilience"].includes(item.stableId));
  assert.equal(outdated.items.length, 72);
  assert.throws(() => validateExport(outdated, content), /every public ID/);
  const missing = structuredClone(value);
  missing.items = missing.items.filter(item => item.stableId !== "vscode-extension");
  assert.throws(() => validateExport(missing, content), /every public ID/);
  const unexpected = structuredClone(value);
  unexpected.items.push({ stableId: "unapproved-scope", workflow: "Backlog", availability: "NotYetAvailable" });
  assert.throws(() => validateExport(unexpected, content), /unknown or nonpublic/);
  for (const stableId of ["create-and-connect-external-services", "custom-error-pages", "builder-ui-accessibility-remediation"]) {
    assert.deepEqual(value.items.find(item => item.stableId === stableId),
      { stableId, workflow: stableId === "create-and-connect-external-services" ? "InProgress" : "Backlog", availability: "NotYetAvailable",
        ...(stableId === "builder-ui-accessibility-remediation" ? { estimatedQuarter: "2026-Q4" } : {}) });
  }
  assert.deepEqual(value.items.find(item => item.stableId === "custom-stopped-app-pages"),
    { stableId: "custom-stopped-app-pages", workflow: "Done", availability: "PublicPreview" });
  assert.equal(content.find(item => item.id === "custom-stopped-app-pages").completedDate, undefined);
  assert.equal(content.find(item => item.id === "stable-outbound-ip-addresses").completedDate, undefined);
  const previous = structuredClone(value);
  previous.items = previous.items.filter(item => !["create-and-connect-external-services", "custom-error-pages", "custom-stopped-app-pages", "contextual-ui-feedback", "builder-ui-accessibility-remediation", "stable-outbound-ip-addresses"].includes(item.stableId));
  assert.equal(previous.items.length, 71);
  assert.throws(() => validateExport(previous, content), /every public ID/);
});

test("strict export allows only sanitized fields and complete known public membership", () => {
  assert.equal(validateExport(snapshot(), roadmap).items.length, 2);
  for (const mutate of [
    value => { value.owner = "not-allowed"; },
    value => { value.items[0].title = "not-allowed"; },
    value => { value.items[0].issueUrl = "https://example.com/not-allowed"; },
    value => { value.items[0].targetQuarter = "not-allowed"; },
    value => { value.items[0].engineeringNotes = "not-allowed"; },
    value => { value.schemaVersion = "1"; },
    value => { value.schemaVersion = 4; },
    value => { value.items = {}; },
    value => { value.items[0] = null; },
    value => { delete value.items[0].availability; },
    value => { value.items[0].stableId = "unknown-id"; },
    value => { value.items[0].stableId = "example-draft"; },
    value => { value.items.push({ ...value.items[0] }); },
    value => { value.items.pop(); },
    value => { value.items[0].workflow = "In progress"; },
    value => { value.items[0].workflow = "Approved"; },
    value => { value.items[0].workflow = "__proto__"; },
    value => { value.items[0].availability = "Private preview"; },
    value => { value.items[0].availability = {}; },
  ]) {
    const value = snapshot();
    mutate(value);
    assert.throws(() => validateExport(value, roadmap));
    assert.throws(() => applyReview(value, roadmap, "2026-11-09"));
  }
  for (const value of [null, [], {}, { schemaVersion: 1 }, { items: [] }]) {
    assert.throws(() => validateExport(value, roadmap));
  }
  assert.throws(() => validateExport(snapshot(), [...roadmap, roadmap[0]]), /duplicate IDs/);
});

test("version 3 requires reviewed public titles, detects title drift and applies titles without status provenance", () => {
  const value = snapshot();
  value.schemaVersion = 3;
  value.items[0].workflow = "InProgress";
  for (const item of value.items) item.title = "Short title";
  assert.deepEqual(getDrift(value, roadmap), [{
    id: "example-app",
    before: { title: "Customer wording", workflow: "In progress", availability: "Private preview", estimatedQuarter: undefined },
    after: { title: "Short title", workflow: "In progress", availability: "Private preview", estimatedQuarter: undefined },
  }, {
    id: "example-done",
    before: { title: undefined, workflow: "Done", availability: "Private preview", estimatedQuarter: undefined },
    after: { title: "Short title", workflow: "Done", availability: "Private preview", estimatedQuarter: undefined },
  }]);
  const reviewed = applyReview(value, roadmap, "2026-11-30");
  assert.deepEqual(reviewed[0], { ...roadmap[0], title: "Short title" });
  assert.deepEqual(reviewed[1], { ...roadmap[1], title: "Short title" });
  assert.deepEqual(reviewed[2], roadmap[2]);
  assert.deepEqual(getDrift(value, reviewed), []);
  value.items[0].workflow = "Done";
  const changed = applyReview(value, reviewed, "2026-11-30")[0];
  assert.equal(changed.title, "Short title");
  assert.match(changed.rationale, /Reviewed status alignment on 2026-11-30: Shipped/);
  for (const title of [undefined, null, "", "  ", " Padded", "Two\nlines", "x".repeat(81), 3]) {
    const invalid = structuredClone(value);
    if (title === undefined) delete invalid.items[0].title;
    else invalid.items[0].title = title;
    assert.throws(() => validateExport(invalid, roadmap));
  }
  const untitledV2 = snapshot();
  untitledV2.schemaVersion = 2;
  untitledV2.items[0].title = "Not allowed before version 3";
  assert.throws(() => validateExport(untitledV2, roadmap), /exactly/);
});

test("future availability stages are explicit enums, not implicitly assigned", () => {
  for (const availability of ["NotYetAvailable", "PrivatePreview", "PublicPreview", "GA"]) {
    const value = snapshot();
    value.items[0].availability = availability;
    validateExport(value, roadmap);
    const expected = { NotYetAvailable: "Not yet available", PrivatePreview: "Private preview", PublicPreview: "Public preview", GA: "GA" };
    const reviewed = applyReview(value, roadmap, "2026-11-09")[0];
    assert.equal(reviewed.availability, expected[availability]);
    assert.ok(reviewed.rationale.includes(`Shipped / ${expected[availability]}`));
    assert.doesNotMatch(reviewed.rationale, /No .*general availability/);
  }
  for (const workflow of ["Backlog", "InProgress", "Done"]) {
    const value = snapshot();
    value.items[0].workflow = workflow;
    validateExport(value, roadmap);
  }
});

test("version 2 validates reviewed calendar estimates, detects timing drift and clears TBD without changing availability", () => {
  const value = snapshot();
  value.schemaVersion = 2;
  value.items[0].workflow = "InProgress";
  value.items[0].estimatedQuarter = "2027-Q1";
  const result = applyReview(value, roadmap, "2026-11-22");
  assert.equal(result[0].estimatedQuarter, "2027-Q1");
  assert.equal(result[0].workflow, "In progress");
  assert.equal(result[0].availability, "Private preview");
  assert.equal(result[0].completedDate, undefined);
  assert.deepEqual(getDrift(value, result), []);
  assert.throws(() => validateExport(snapshot(), result), /version 2/);
  delete value.items[0].estimatedQuarter;
  assert.equal(getDrift(value, result).length, 1);
  assert.equal(applyReview(value, result, "2026-11-22")[0].estimatedQuarter, undefined);
  for (const quarter of ["TBD", "Q1", "FY2027-Q1", "2027-Q0", "2027-Q5", null, 2027]) {
    value.items[0].estimatedQuarter = quarter;
    assert.throws(() => validateExport(value, roadmap), /calendar-year/);
  }
  value.items[0].estimatedQuarter = "2027-Q1";
  value.items[0].owner = "private";
  assert.throws(() => validateExport(value, roadmap), /exactly/);
});

test("drift compares translated states by stable ID, regardless of export order", () => {
  const value = snapshot();
  value.items.reverse();
  assert.deepEqual(getDrift(value, roadmap), [{
    id: "example-app",
    before: { workflow: "In progress", availability: "Private preview" },
    after: { workflow: "Done", availability: "Private preview" },
  }]);
  value.items.find(item => item.stableId === "example-app").workflow = "InProgress";
  assert.deepEqual(getDrift(value, roadmap), []);
});

test("review preserves curated fields, IDs, provisional flags, dates and historical rationale", () => {
  const before = structuredClone(roadmap);
  const reviewed = applyReview(snapshot(), roadmap, "2026-11-09");
  assert.deepEqual(roadmap, before);
  for (const key of ["id", "number", "title", "summary", "description", "publicLink", "relatedItem", "provisional"]) {
    assert.equal(reviewed[0][key], roadmap[0][key], key);
  }
  assert.equal(reviewed[0].workflow, "Done");
  assert.equal(reviewed[0].completedDate, undefined);
  assert.match(reviewed[0].rationale, /Completion date not recorded; this review date is not a completion or release date/);
  assert.match(reviewed[0].rationale, /does not broaden the documented capability scope/);
  assert.ok(reviewed[0].rationale.endsWith(roadmap[0].rationale));
  assert.deepEqual(reviewed[1], roadmap[1]);
  assert.deepEqual(reviewed[2], roadmap[2]);
  assert.deepEqual(applyReview(snapshot(), reviewed, "2026-11-09"), reviewed);
  const regressed = snapshot();
  regressed.items[1].workflow = "InProgress";
  assert.equal(applyReview(regressed, roadmap, "2026-11-09")[1].completedDate, "2026-10-12");
  for (const date of [undefined, "2026-02-30", "2026-2-01", "2099-01-01"]) {
    assert.throws(() => applyReview(snapshot(), roadmap, date), /review-date/);
  }
  assert.throws(() => applyReview(regressed, roadmap, "2026-10-01"), /predates/);
});

test("CLI check is read-only, invalid imports never write, and imports persist a sanitized snapshot", async () => {
  const directory = await mkdtemp(join(tmpdir(), "roadmap-review-"));
  try {
    await mkdir(join(directory, "src/content"), { recursive: true });
    await mkdir(join(directory, "docs"));
    const content = join(directory, "src/content/roadmap.json");
    const input = join(directory, "review.json");
    const saved = join(directory, "docs/roadmap-reviewed-export.json");
    const original = JSON.stringify(roadmap);
    await writeFile(content, original);
    await writeFile(input, JSON.stringify(snapshot()));
    await assert.rejects(runReview(["check", input], directory), /mismatch/);
    assert.equal(await readFile(content, "utf8"), original);
    await assert.rejects(readFile(saved), { code: "ENOENT" });
    const titled = snapshot();
    titled.schemaVersion = 3;
    titled.items = titled.items.map(({ stableId, ...rest }) => ({ stableId, title: `Short ${stableId}`, ...rest }));
    await writeFile(input, JSON.stringify(titled));
    await assert.rejects(runReview(["import", input, "--review-date", "2026-02-30"], directory), /review-date/);
    assert.equal(await readFile(content, "utf8"), original);
    const invalid = structuredClone(titled);
    invalid.items[0].owner = "not-allowed";
    await writeFile(input, JSON.stringify(invalid));
    await assert.rejects(runReview(["import", input, "--review-date", "2026-11-09"], directory), /exactly/);
    assert.equal(await readFile(content, "utf8"), original);
    await writeFile(input, JSON.stringify(snapshot()));
    await assert.rejects(runReview(["import", input, "--review-date", "2026-11-09"], directory), /version 3/);
    assert.equal(await readFile(content, "utf8"), original);
    await assert.rejects(readFile(saved), { code: "ENOENT" });
    await writeFile(input, JSON.stringify(titled));
    await runReview(["import", input, "--review-date", "2026-11-09"], directory);
    assert.deepEqual(JSON.parse(await readFile(saved, "utf8")), titled);
    assert.deepEqual(JSON.parse(await readFile(content, "utf8")).map(item => item.title), ["Short example-app", "Short example-done", undefined]);
    assert.equal(JSON.parse(await readFile(content, "utf8"))[0].completedDate, undefined);
    assert.deepEqual(await runReview(["check"], directory), []);
    assert.deepEqual(await runReview(["check", input], directory), []);
    for (const args of [[], ["apply"], ["check", input, "--write"], ["import", input], ["import"]]) {
      await assert.rejects(runReview(args, directory), /Usage/);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
