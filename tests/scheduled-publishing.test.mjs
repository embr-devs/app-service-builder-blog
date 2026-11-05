import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { publicationTimestamp, getPublicationCutoff, isPostPublished } from "../src/lib/publication.mjs";
import { publicationManifest, missingPublishedPosts, publicationUrl, fetchPublication } from "../scripts/publication-manifest.mjs";
import { appUrl, operationUrl, cutoffPatch, requestId, deployPublication, recoverPublication, publicationRequired } from "../scripts/scheduled-publishing.mjs";
import { parse } from "yaml";

test("scheduling accepts omitted/blank values and requires an explicit timezone for real calendar timestamps", () => {
  for (const value of [undefined, null, "", " \n "]) assert.equal(publicationTimestamp.parse(value), undefined);
  assert.equal(publicationTimestamp.parse("2026-11-12T09:00:00-05:00").toISOString(), "2026-11-12T14:00:00.000Z");
  assert.equal(publicationTimestamp.parse("2026-11-12T14:00:00Z").toISOString(), "2026-11-12T14:00:00.000Z");
  for (const value of ["2026-11-12", "2026-11-12T09:00:00", "2026-02-30T09:00:00Z", "next week", false, 1, new Date()]) {
    assert.equal(publicationTimestamp.safeParse(value).success, false, String(value));
  }
});

test("drafts never publish; schedules include the exact boundary, while date alone never gates publication", () => {
  const publishAt = new Date("2026-11-12T14:00:00Z");
  assert.equal(isPostPublished({ draft: false }), true);
  assert.equal(isPostPublished({ draft: true }), false);
  assert.equal(isPostPublished({ draft: false, publishAt }, new Date(publishAt.valueOf() - 1)), false);
  assert.equal(isPostPublished({ draft: false, publishAt }, publishAt), true);
  assert.equal(isPostPublished({ draft: true, publishAt }, new Date(publishAt.valueOf() + 1)), false);
  assert.equal(getPublicationCutoff(undefined, publishAt.valueOf()).toISOString(), publishAt.toISOString());
  assert.throws(() => getPublicationCutoff("2026-11-13T00:00:00Z", publishAt.valueOf()), /future/);
  assert.throws(() => getPublicationCutoff("invalid", publishAt.valueOf()));
});

const manifest = { version: 1, cutoff: "2020-01-01T00:00:00.000Z", posts: ["one"] };
const target = "/subscriptions/00000000-0000-0000-0000-000000000001/resourceGroups/blog/providers/Microsoft.Web/builderApps/blog";

test("durable intents block later runs until reconciled, and original reruns retain their cutoff", () => {
  const latest = { payload: { runId: "123", cutoff: manifest.cutoff, target } };
  const now = Date.parse("2021-01-01T00:00:00Z");
  assert.equal(recoverPublication(undefined, undefined, "124", target, now).cutoff, new Date(now).toISOString());
  for (const state of [undefined, "pending", "in_progress", "failure", "error"]) {
    assert.throws(() => recoverPublication(latest, { state }, "124", target, now), /unresolved/);
  }
  for (const state of ["success", "inactive"]) {
    assert.equal(recoverPublication(latest, { state }, "124", target, now).deployment, undefined);
  }
  assert.equal(recoverPublication(latest, { state: "in_progress" }, "123", target, now).cutoff, manifest.cutoff);
  assert.throws(() => recoverPublication(latest, { state: "pending" }, "123", target + "other", now), /different app/);
  assert.throws(() => recoverPublication(latest, { state: "inactive" }, "123", target, now), /retired/);
});

test("publication comparison is idempotent and rejects malformed or newer live snapshots", () => {
  assert.deepEqual(missingPublishedPosts(manifest, manifest), []);
  assert.deepEqual(missingPublishedPosts({ ...manifest, posts: ["one", "two"] }, manifest), ["two"]);
  assert.throws(() => missingPublishedPosts(manifest, { ...manifest, cutoff: "2021-01-01T00:00:00Z" }), /newer/);
  for (const value of [{}, { ...manifest, posts: ["../x"] }, { ...manifest, posts: ["one", "one"] }]) {
    assert.equal(publicationManifest.safeParse(value).success, false);
  }
});

test("only an explicit manual smoke test rebuilds when no articles are missing", () => {
  assert.equal(publicationRequired(["one"], undefined, {}), true);
  assert.equal(publicationRequired([], { id: 1 }, {}), true);
  for (const event of ["schedule", "push", undefined]) {
    assert.equal(publicationRequired([], undefined, { event, requested: "true" }), false);
  }
  for (const requested of [undefined, "false", "", true]) {
    assert.equal(publicationRequired([], undefined, { event: "workflow_dispatch", requested }), false);
  }
  assert.equal(publicationRequired([], undefined, { event: "workflow_dispatch", requested: "true" }), true);
});

test("public manifest fetching uses the public base, avoids caches and fails explicitly", async () => {
  assert.equal(publicationUrl("https://example.test/blog/").pathname, "/blog/publication.json");
  for (const value of ["http://example.test/", "https://user:pass@example.test/", "https://example.test/blog", "https://example.test/?x=1"]) {
    assert.throws(() => publicationUrl(value));
  }
  const result = await fetchPublication("https://example.test/blog/", async (url, options) => {
    assert.equal(url.pathname, "/blog/publication.json");
    assert.ok(url.searchParams.has("publication-check"));
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
    return Response.json(manifest);
  });
  assert.deepEqual(result, manifest);
  await assert.rejects(fetchPublication("https://example.test/", async () => new Response("", { status: 404 })), /HTTP 404/);
});

test("ARM targets and operation receipts cannot send credentials to another app or host", () => {
  assert.equal(appUrl(target).origin, "https://management.azure.com");
  const operation = `${appUrl(target).origin}${target}/operationStatuses/dep_123?api-version=2026-09-01-preview`;
  assert.equal(operationUrl(operation, target).href, operation);
  for (const value of [
    operation.replace("management.azure.com", "attacker.test"),
    operation.replace("/builderApps/blog/", "/builderApps/other/"),
    operation.replace("/operationStatuses/dep_123", "/operationStatuses/../deploy"),
    "https://user:pass@management.azure.com" + target + "/operationStatuses/x",
  ]) assert.throws(() => operationUrl(value, target));
  assert.throws(() => appUrl(target + "/deploy"));
  assert.equal(requestId("123"), requestId("123"));
  assert.notEqual(requestId("123"), requestId("124"));
  assert.match(requestId("123"), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
});

test("cutoff updates preserve every other variable without reading or resending its value", () => {
  const patch = cutoffPatch({ properties: { versionConfiguration: { variables: [
    { name: "PGPASSWORD", value: "must-not-be-sent" },
    { name: "SITE_URL" }, { name: "blog_publication_cutoff" },
  ] } } }, manifest.cutoff);
  assert.deepEqual(patch.properties.versionConfiguration.variables, [
    { name: "PGPASSWORD" }, { name: "SITE_URL" },
    { name: "BLOG_PUBLICATION_CUTOFF", value: manifest.cutoff },
  ]);
  assert.ok(!JSON.stringify(patch).includes("must-not-be-sent"));
  assert.throws(() => cutoffPatch({}, manifest.cutoff), /refusing/);
});

function fixture(previous, phases = ["Succeeded"]) {
  const calls = [];
  const statuses = [];
  let clock = 0;
  const state = { cutoff: manifest.cutoff, deployment: { payload: {
    target, cutoff: manifest.cutoff, requestId: requestId("123"), posts: ["one"],
  } } };
  const response = (headers = {}) => ({ headers: new Headers(headers) });
  return {
    calls, statuses, state,
    dependencies: {
      now: () => clock,
      wait: async (ms) => { clock += ms; },
      publishStatus: async (phase, description) => {
        if (!phase) return previous;
        statuses.push({ phase, description });
      },
      readPublication: async () => manifest,
      readArticle: async (slug) => { calls.push(["article", slug]); },
      arm: async (url, method = "GET", body) => {
        calls.push([method, url.href, body]);
        if (method === "PATCH") return { data: {}, response: response() };
        if (method === "POST") return {
          data: { deploymentId: "dep_123" },
          response: response({ "Azure-AsyncOperation": `https://management.azure.com${target}/operationStatuses/dep_123`, "Retry-After": "5" }),
        };
        if (url.pathname.includes("operationStatuses")) return { data: { status: phases.length > 1 ? phases.shift() : phases[0] }, response: response() };
        return { data: { properties: {
          sourceIntegrationState: "Configured",
          source: { displayName: "embr-devs/app-service-builder-blog", reference: "main" },
          versionConfiguration: { variables: [] },
        } }, response: response() };
      },
    },
  };
}

test("a fresh publication saves a cutoff, records a checkpoint, rebuilds and verifies routes before success", async (t) => {
  const original = process.env.GITHUB_REPOSITORY;
  process.env.GITHUB_REPOSITORY = "embr-devs/app-service-builder-blog";
  t.after(() => original === undefined ? delete process.env.GITHUB_REPOSITORY : process.env.GITHUB_REPOSITORY = original);
  const f = fixture({ state: "pending" }, ["Running", "Succeeded"]);
  await deployPublication(f.state, f.dependencies);
  assert.equal(f.calls[1][0], "PATCH");
  assert.deepEqual(f.calls.find(([method]) => method === "POST")[2], { idempotencyKey: requestId("123"), rebuild: true });
  assert.equal(f.statuses[0].phase, "in_progress");
  assert.equal(f.statuses.at(-1).phase, "success");
  assert.ok(f.calls.some(([kind]) => kind === "article"));
});

test("lost ARM responses reconcile with the same request ID, without overwriting the cutoff again", async () => {
  const f = fixture({ state: "in_progress", description: "Cutoff saved; reconcile the ARM rebuild." });
  await deployPublication(f.state, f.dependencies);
  assert.equal(f.calls[0][0], "POST");
  assert.equal(f.calls.filter(([method]) => method === "PATCH").length, 0);
  assert.equal(f.calls[0][2].idempotencyKey, requestId("123"));
});

test("terminal failures, unknown statuses, timeouts and unserved output never report publication success", async () => {
  for (const phases of [["Failed"], ["Unknown"], ["Running"]]) {
    const f = fixture({ state: "in_progress", description: "Cutoff saved; reconcile the ARM rebuild." }, phases);
    await assert.rejects(deployPublication(f.state, f.dependencies));
    assert.ok(!f.statuses.some(({ phase }) => phase === "success"));
  }
  const f = fixture({ state: "in_progress", description: "Cutoff saved; reconcile the ARM rebuild." });
  f.dependencies.readArticle = async () => { throw new Error("Article returned 404"); };
  await assert.rejects(deployPublication(f.state, f.dependencies), /404/);
  assert.ok(!f.statuses.some(({ phase }) => phase === "success"));
  const failed = fixture({ state: "failure" });
  await assert.rejects(deployPublication(failed.state, failed.dependencies), /terminally/);
  assert.equal(failed.calls.length, 0);
});

test("hourly workflow is opt-in, main-only, OIDC-authenticated and cannot cancel an accepted publication", async () => {
  const source = await readFile(new URL("../.github/workflows/scheduled-publishing.yml", import.meta.url), "utf8");
  assert.match(source, /cron: "17 \* \* \* \*"/);
  assert.match(source, /vars\.BLOG_SCHEDULED_PUBLISHING == 'true'/);
  assert.match(source, /github\.ref == 'refs\/heads\/main'/);
  assert.match(source, /cancel-in-progress: false/);
  assert.match(source, /deployments: write/);
  assert.match(source, /id-token: write/);
  const workflow = parse(source);
  assert.equal(workflow.on.workflow_dispatch.inputs.verify_deployment.type, "boolean");
  assert.equal(workflow.on.workflow_dispatch.inputs.verify_deployment.default, false);
  assert.equal(workflow.jobs.publish.env.BLOG_VERIFY_DEPLOYMENT, "${{ github.event_name == 'workflow_dispatch' && inputs.verify_deployment }}");
  assert.doesNotMatch(source, /client-secret|builder login|audience: https:\/\/management.azure.com/);
  for (const [, ref] of source.matchAll(/uses: ([^\s]+)/g)) assert.match(ref, /@[a-f0-9]{40}$/);
});
