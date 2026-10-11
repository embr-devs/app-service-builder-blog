export const featureRequests = {
  repository: "microsoft/azure-app-service-builder",
  label: "enhancement",
  issuesUrl: "https://github.com/microsoft/azure-app-service-builder/issues?q=is%3Aissue%20label%3Aenhancement",
  submitUrl: "https://github.com/microsoft/azure-app-service-builder/issues/new?template=02-feature-request.yml",
};

export function normalizeFeatureRequest(issue) {
  if (!issue || typeof issue !== "object") throw new Error("Invalid GitHub issue.");
  if (issue.pull_request) return null;
  const count = (value) => Number.isSafeInteger(value) && value >= 0;
  if (!Number.isSafeInteger(issue.number) || issue.number < 1 ||
    issue.html_url !== `https://github.com/${featureRequests.repository}/issues/${issue.number}` ||
    typeof issue.title !== "string" || !issue.title.trim() ||
    !["open", "closed"].includes(issue.state) ||
    typeof issue.created_at !== "string" || !Number.isFinite(Date.parse(issue.created_at)) ||
    !Array.isArray(issue.labels) || !issue.labels.every(label => typeof label?.name === "string") ||
    !count(issue.reactions?.["+1"]) || !count(issue.reactions?.["-1"]) || !count(issue.comments)) {
    throw new Error("GitHub returned an invalid feature request.");
  }
  const labels = issue.labels.map(label => label.name);
  if (!labels.includes(featureRequests.label)) return null;
  const status = labels.includes("duplicate") ? "Duplicate" : labels.includes("wontfix") ? "Not planned" :
    issue.state === "closed" ? "Closed" : labels.includes("needs-triage") ? "Needs triage" : "Open";
  return {
    number: issue.number, title: issue.title.slice(0, 512), url: issue.html_url,
    summary: typeof issue.body === "string" ? (issue.body.match(/### Customer problem\s+([\s\S]*?)(?=\n### |$)/)?.[1] ?? "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[#*_`>]/g, "").replace(/\s+/g, " ").trim().slice(0, 240) : "",
    createdAt: issue.created_at, state: issue.state, status,
    upvotes: issue.reactions["+1"], downvotes: issue.reactions["-1"], comments: issue.comments,
  };
}

export function createFeatureRequestStore({ fetcher = fetch, now = Date.now } = {}) {
  let cache;
  const load = async () => {
    const requests = [];
    const signal = AbortSignal.timeout(4_000);
    for (let page = 1; page <= 10; page++) {
      const url = new URL(`https://api.github.com/repos/${featureRequests.repository}/issues`);
      url.search = new URLSearchParams({
        labels: featureRequests.label, state: "all", sort: "created", direction: "desc",
        per_page: "100", page: String(page),
      }).toString();
      const response = await fetcher(url, {
        signal, redirect: "error",
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!response.ok) throw new Error(`GitHub feature requests returned HTTP ${response.status}.`);
      let text = "";
      let bytes = 0;
      const decoder = new TextDecoder();
      for await (const chunk of response.body) {
        bytes += chunk.byteLength;
        if (bytes > 2 * 1024 * 1024) throw new Error("GitHub feature response is too large.");
        text += decoder.decode(chunk, { stream: true });
      }
      text += decoder.decode();
      const issues = JSON.parse(text);
      if (!Array.isArray(issues) || issues.length > 100) throw new Error("Invalid GitHub feature response.");
      for (const issue of issues) {
        const request = normalizeFeatureRequest(issue);
        if (request && !requests.some(prior => prior.number === request.number)) requests.push(request);
      }
      if (issues.length < 100) return { requests, truncated: false, fetchedAt: new Date(now()).toISOString() };
    }
    return { requests, truncated: true, fetchedAt: new Date(now()).toISOString() };
  };
  return {
    read() {
      if (cache && cache.expiresAt > now()) return cache.promise;
      const entry = { expiresAt: now() + 300_000, promise: null };
      entry.promise = load().catch(error => {
        entry.expiresAt = now() + 30_000;
        throw error;
      });
      cache = entry;
      return entry.promise;
    },
  };
}
