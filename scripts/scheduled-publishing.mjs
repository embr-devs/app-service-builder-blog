import { execFileSync } from "node:child_process";
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { fetchPublication, missingPublishedPosts, publicationManifest, publicationUrl } from "./publication-manifest.mjs";

const environment = "blog-scheduled-publication";
const checkpoint = "Cutoff saved; reconcile the ARM rebuild.";
const apiVersion = "2026-09-01-preview";

export function appUrl(resourceId) {
  if (!/^\/subscriptions\/[0-9a-f-]{36}\/resourceGroups\/[a-z0-9_.()-]+\/providers\/Microsoft\.Web\/builderApps\/[a-z0-9-]+$/i.test(resourceId)) {
    throw new Error("BLOG_BUILDER_RESOURCE_ID must identify exactly one Builder app.");
  }
  return new URL(`${resourceId}?api-version=${apiVersion}`, "https://management.azure.com");
}

export function operationUrl(value, resourceId) {
  const url = new URL(value);
  const prefix = `${appUrl(resourceId).pathname}/operationStatuses/`.toLowerCase();
  if (url.origin !== "https://management.azure.com" || url.username || url.password
    || !url.pathname.toLowerCase().startsWith(prefix)
    || !/^[a-z0-9_-]+$/i.test(url.pathname.slice(prefix.length))
    || url.hash) throw new Error("ARM returned an operation URL outside the selected app.");
  return url;
}

export function cutoffPatch(app, cutoff) {
  const variables = app.properties?.versionConfiguration?.variables;
  if (!Array.isArray(variables) || variables.some((entry) => typeof entry.name !== "string")) {
    throw new Error("ARM did not return the desired variable names; refusing to replace the variable list.");
  }
  return { properties: { versionConfiguration: { variables: [
    ...variables.filter((entry) => entry.name.toUpperCase() !== "BLOG_PUBLICATION_CUTOFF")
      .map(({ name }) => ({ name })),
    { name: "BLOG_PUBLICATION_CUTOFF", value: cutoff },
  ] } } };
}

export function requestId(runId) {
  const hex = createHash("sha256").update(`blog-publication:${runId}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function command(program, args, input) {
  try {
    return execFileSync(program, args, {
      input, encoding: "utf8", timeout: 60_000, maxBuffer: 2 * 1024 * 1024,
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
  } catch {
    throw new Error(`${program} authentication/API command failed. Check the selected account and workflow permissions; credentials and command output have been withheld.`);
  }
}

function github(path, body) {
  return JSON.parse(command("gh", [
    "api", `repos/${process.env.GITHUB_REPOSITORY}/${path}`,
    ...(body ? ["--method", "POST", "--input", "-"] : []),
  ], body ? JSON.stringify(body) : undefined));
}

function status(id, state, description) {
  return github(`deployments/${id}/statuses`, {
    state, description, auto_inactive: false,
    log_url: `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`,
  });
}

async function save(state) {
  await writeFile(resolve(process.env.RUNNER_TEMP, "scheduled-publication.json"), JSON.stringify(state));
}

async function load() {
  return JSON.parse(await readFile(resolve(process.env.RUNNER_TEMP, "scheduled-publication.json"), "utf8"));
}

export function recoverPublication(latest, latestStatus, runId, target, now = Date.now()) {
  const own = latest?.payload?.runId === runId;
  if (latest && !["success", "inactive"].includes(latestStatus?.state) && !own) {
    throw new Error(`An earlier publication is unresolved. Re-run its original workflow to reconcile it: ${latestStatus?.log_url || latest.html_url}`);
  }
  if (own && latestStatus?.state === "inactive") throw new Error("This publication was retired. Start a new workflow run.");
  const cutoff = own ? latest.payload.cutoff : new Date(now).toISOString();
  publicationManifest.parse({ version: 1, cutoff, posts: [] });
  if (Date.parse(cutoff) > now) throw new Error("Publication cutoff is in the future.");
  if (own && latest.payload.target !== target) {
    throw new Error("The pending publication belongs to a different app; reconcile it before changing targets.");
  }
  return { cutoff, deployment: own ? latest : undefined };
}

async function prepare() {
  if (process.env.GITHUB_REF !== "refs/heads/main") throw new Error("Scheduled publishing runs only on main.");
  appUrl(process.env.BLOG_BUILDER_RESOURCE_ID);
  publicationUrl(process.env.BLOG_PUBLIC_SITE_URL);
  const deployments = github(`deployments?environment=${environment}&per_page=1`);
  if (!Array.isArray(deployments)) throw new Error("GitHub did not return deployment history.");
  const latest = deployments[0];
  const latestStatus = latest && github(`deployments/${latest.id}/statuses?per_page=1`)[0];
  const state = recoverPublication(latest, latestStatus, process.env.GITHUB_RUN_ID, process.env.BLOG_BUILDER_RESOURCE_ID);
  await save(state);
  await appendFile(process.env.GITHUB_ENV, `BLOG_PUBLICATION_CUTOFF=${state.cutoff}\n`);
}

export function publicationRequired(missing, deployment, {
  event = process.env.GITHUB_EVENT_NAME,
  requested = process.env.BLOG_VERIFY_DEPLOYMENT,
} = {}) {
  return missing.length > 0 || Boolean(deployment)
    || (event === "workflow_dispatch" && requested === "true");
}

async function decide() {
  const state = await load();
  const candidate = publicationManifest.parse(JSON.parse(await readFile("dist/publication.json", "utf8")));
  if (candidate.cutoff !== state.cutoff) throw new Error("Candidate build used a different publication cutoff.");
  const live = await fetchPublication(process.env.BLOG_PUBLIC_SITE_URL);
  const missing = missingPublishedPosts(candidate, live);
  const due = publicationRequired(missing, state.deployment);
  if (due && !state.deployment) {
    // Persist the intent before any Azure write so a lost runner cannot lose its request ID.
    state.deployment = github("deployments", {
      ref: process.env.GITHUB_SHA, environment, auto_merge: false, required_contexts: [],
      production_environment: true,
      description: "Scheduled blog publication",
      payload: {
        runId: process.env.GITHUB_RUN_ID, cutoff: state.cutoff,
        target: process.env.BLOG_BUILDER_RESOURCE_ID,
        requestId: requestId(process.env.GITHUB_RUN_ID), posts: candidate.posts,
      },
    });
    status(state.deployment.id, "pending", "Publication intent recorded; Azure changes have not started.");
  }
  await save(state);
  await appendFile(process.env.GITHUB_OUTPUT, `due=${due}\n`);
  console.log(due ? `Publication/reconciliation or approved smoke test required; ${missing.length} missing article(s).` : "No articles are due; no Azure deployment requested.");
}

export async function deployPublication(state, {
  arm, publishStatus, readPublication, readArticle,
  wait = (ms) => new Promise((done) => setTimeout(done, ms)),
  now = Date.now,
}) {
  const intent = state.deployment.payload;
  publicationManifest.parse({ version: 1, cutoff: intent.cutoff, posts: intent.posts });
  const target = intent.target;
  const url = appUrl(target);
  if (state.cutoff !== intent.cutoff) throw new Error("Publication intent cutoff changed.");
  const previous = await publishStatus();
  if (previous?.state === "failure") throw new Error("This ARM deployment failed terminally. Inspect it before starting a new publication intent.");
  if (previous?.description !== checkpoint && previous?.state !== "success") {
    const live = await readPublication();
    if (Date.parse(live.cutoff) > Date.parse(intent.cutoff)) {
      throw new Error("Live cutoff is newer than this intent; refusing to move publication backward.");
    }
    const { data: app, response } = await arm(url);
    if (app.properties?.sourceIntegrationState !== "Configured"
      || app.properties?.source?.displayName?.toLowerCase() !== process.env.GITHUB_REPOSITORY?.toLowerCase()
      || app.properties?.source?.reference !== "main") {
      throw new Error("Builder source must remain configured for this repository's main branch.");
    }
    await arm(url, "PATCH", cutoffPatch(app, intent.cutoff), {
      ...(response.headers.get("etag") ? { "If-Match": response.headers.get("etag") } : {}),
    });
    await publishStatus("in_progress", checkpoint);
  }
  const deploy = new URL(url);
  deploy.pathname += "/deploy";
  const accepted = await arm(deploy, "POST", { idempotencyKey: intent.requestId, rebuild: true });
  const operation = operationUrl(accepted.response.headers.get("Azure-AsyncOperation"), target);
  const deadline = now() + 25 * 60_000;
  let retryAfter = accepted.response.headers.get("Retry-After");
  for (;;) {
    if (now() >= deadline) throw new Error("ARM deployment is still unresolved. Re-run this workflow, not a new deployment.");
    await wait(Math.min(60, Math.max(5, Number(retryAfter) || 5)) * 1000);
    const result = await arm(operation);
    retryAfter = result.response.headers.get("Retry-After");
    const phase = result.data.status?.toLowerCase();
    if (["failed", "canceled", "cancelled"].includes(phase)) {
      await publishStatus("failure", `ARM deployment ended ${phase}; inspect the operation before retrying.`);
      throw new Error(`ARM deployment ended ${phase}. Operation: ${operation.href}`);
    }
    if (phase === "succeeded") break;
    if (!["accepted", "running", "inprogress", "notstarted"].includes(phase)) {
      throw new Error("ARM returned an unknown deployment status; reconcile this workflow before another publication.");
    }
  }
  for (let attempt = 0; attempt < 12; attempt++) {
    const live = await readPublication();
    if (live.cutoff === intent.cutoff && intent.posts.every((slug) => live.posts.includes(slug))) {
      for (const slug of intent.posts) await readArticle(slug);
      await publishStatus("success", "Fresh build completed and public article routes were verified.");
      return;
    }
    await wait(10_000);
  }
  throw new Error("ARM succeeded but the public publication manifest has not converged; reconcile this workflow.");
}

async function deploy() {
  const state = await load();
  const target = state.deployment.payload.target;
  if (target !== process.env.BLOG_BUILDER_RESOURCE_ID) throw new Error("Publication target changed.");
  const subscription = target.split("/")[2];
  const arm = async (url, method = "GET", body, headers = {}) => {
    const token = command("az", [
      "account", "get-access-token", "--subscription", subscription,
      "--resource", "https://management.azure.com", "--query", "accessToken", "--output", "tsv",
    ]);
    const response = await fetch(url, {
      method, redirect: "error", signal: AbortSignal.timeout(60_000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...headers },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new Error(`ARM ${method} failed: HTTP ${response.status}. Reconcile the saved publication intent before retrying.`);
    return { data: await response.json(), response };
  };
  await deployPublication(state, {
    arm,
    publishStatus: async (phase, description) => phase
      ? status(state.deployment.id, phase, description)
      : github(`deployments/${state.deployment.id}/statuses?per_page=1`)[0],
    readPublication: () => fetchPublication(process.env.BLOG_PUBLIC_SITE_URL),
    readArticle: async (slug) => {
      const url = new URL(`posts/${slug}.html`, process.env.BLOG_PUBLIC_SITE_URL);
      const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`Published article ${slug} returned HTTP ${response.status}.`);
      await response.body?.cancel();
    },
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const action = { prepare, decide, deploy }[process.argv[2]];
  if (!action) throw new Error("Use scheduled-publishing.mjs prepare, decide, or deploy.");
  await action();
}
