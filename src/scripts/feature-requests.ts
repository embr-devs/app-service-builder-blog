import { createFeatureRequestStore, type FeatureRequest, type FeatureRequestFeed } from "../../api/feature-requests.mjs";
import { sitePath } from "../lib/urls";

const root = document.querySelector<HTMLElement>("[data-feature-requests]");
if (root) {
  const list = root.querySelector<HTMLOListElement>("[data-request-list]")!;
  const status = root.querySelector<HTMLElement>("[data-request-status]")!;
  const retry = root.querySelector<HTMLButtonElement>("[data-request-retry]")!;
  const filters = root.querySelector<HTMLFormElement>("[data-request-filters]")!;
  const state = filters.elements.namedItem("state") as HTMLSelectElement;
  const sort = filters.elements.namedItem("sort") as HTMLSelectElement;
  const pagination = root.querySelector<HTMLElement>("[data-request-pagination]")!;
  const previous = root.querySelector<HTMLButtonElement>("[data-request-previous]")!;
  const next = root.querySelector<HTMLButtonElement>("[data-request-next]")!;
  const pageLabel = root.querySelector<HTMLElement>("[data-request-page]")!;
  let feed: FeatureRequestFeed;
  let page = 0;
  let loading = false;
  type VoteTotals = { number: number; upvotes: number; downvotes: number; vote: -1 | 0 | 1 };
  const totals = new Map<number, VoteTotals>();
  const voterKey = "builder-blog-voter";
  const voteUpdateKey = "builder-blog-vote-update";
  const voteStatus = root.querySelector<HTMLElement>("[data-vote-status]")!;
  const refreshVotes = root.querySelector<HTMLButtonElement>("[data-refresh-votes]")!;
  let votesReady = false;
  let saving = false;
  let refreshing = false;
  let uncertain = false;
  let needsRefresh = false;
  const validTotals = (value: unknown): value is VoteTotals => {
    if (!value || typeof value !== "object") return false;
    const row = value as Partial<VoteTotals>;
    return Number.isInteger(row.number) && typeof row.upvotes === "number" &&
      typeof row.downvotes === "number" && Number.isSafeInteger(row.upvotes) && row.upvotes >= 0 &&
      Number.isSafeInteger(row.downvotes) && row.downvotes >= 0 && [-1, 0, 1].includes(row.vote!);
  };
  const readVoter = (create = false): string | null => {
    let voter = window.localStorage.getItem(voterKey);
    if (voter && !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(voter)) {
      throw new Error("Saved voting identifier is invalid. Clear this site's saved voting identifier to choose again.");
    }
    if (!voter && create) {
      voter = crypto.randomUUID();
      window.localStorage.setItem(voterKey, voter);
    }
    return voter;
  };
  const voteHeaders = (create = false): Record<string, string> => {
    const voter = readVoter(create);
    return voter ? { "X-Blog-Voter": voter } : {};
  };
  const updateButtons = () => {
    root.querySelectorAll<HTMLElement>("[data-vote-controls]").forEach(controls => {
      const number = Number(controls.dataset.number);
      const current = totals.get(number);
      const request = feed.requests.find(request => request.number === number)!;
      const closed = request.state !== "open" || ["Duplicate", "Not planned"].includes(request.status);
      controls.querySelectorAll<HTMLButtonElement>("[data-vote-direction]").forEach(button => {
        const direction = Number(button.dataset.voteDirection);
        const selected = current?.vote === direction;
        button.setAttribute("aria-pressed", String(selected));
        button.setAttribute("aria-label", `${selected ? "Remove" : "Add"} ${direction === 1 ? "upvote" : "downvote"} for request #${number}`);
        button.textContent = `${direction === 1 ? "↑ Upvote" : "↓ Downvote"} · ${current ?
          (direction === 1 ? current.upvotes : current.downvotes).toLocaleString() : "—"}`;
        button.disabled = !votesReady || saving || refreshing || uncertain || (closed && !selected);
      });
    });
  };
  const localStore = import.meta.env.DEV ? createFeatureRequestStore() : null;
  const link = (text: string, url: string) => {
    const anchor = document.createElement("a");
    anchor.textContent = text;
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.setAttribute("aria-label", `${text} (opens in a new tab)`);
    return anchor;
  };
  const render = () => {
    const matching = feed.requests.filter(request => state.value === "all" || request.state === state.value);
    matching.sort((a, b) => {
      const av = totals.get(a.number);
      const bv = totals.get(b.number);
      return (sort.value === "supported" && av && bv ?
        (bv.upvotes - bv.downvotes) - (av.upvotes - av.downvotes) || bv.upvotes - av.upvotes : 0) ||
        Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.number - a.number;
    });
    const pages = Math.max(1, Math.ceil(matching.length / 20));
    page = Math.min(page, pages - 1);
    list.replaceChildren();
    for (const request of matching.slice(page * 20, (page + 1) * 20)) {
      const item = document.createElement("li");
      item.className = "feature-request-row";
      const heading = document.createElement("h2");
      heading.append(link(request.title, request.url));
      const meta = document.createElement("p");
      meta.className = "feature-request-meta";
      meta.textContent = `#${request.number} · ${request.status} · ${new Date(request.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })}`;
      const votes = document.createElement("p");
      votes.className = "feature-request-votes";
      votes.textContent = `${request.comments.toLocaleString()} comments on GitHub`;
      const controls = document.createElement("div");
      controls.className = "feature-request-voting";
      controls.dataset.voteControls = "";
      controls.dataset.number = String(request.number);
      controls.setAttribute("role", "group");
      controls.setAttribute("aria-label", `Blog votes for request #${request.number}`);
      for (const direction of [1, -1]) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.voteDirection = String(direction);
        button.addEventListener("click", () => { void saveVote(request.number, direction); });
        controls.append(button);
      }
      const result = document.createElement("p");
      result.dataset.voteResult = String(request.number);
      result.className = "feature-vote-result";
      result.setAttribute("role", "status");
      const closed = request.state !== "open" || ["Duplicate", "Not planned"].includes(request.status);
      if (closed) result.textContent = "Voting is closed for this request. You can still remove an existing vote.";
      const actions = document.createElement("div");
      actions.className = "feature-request-actions";
      actions.append(link(`Discuss on GitHub · #${request.number}`, `${request.url}#issuecomment-new`));
      const summary = document.createElement("p");
      summary.className = "feature-request-summary";
      summary.textContent = request.summary;
      item.append(meta, heading);
      if (request.summary) item.append(summary);
      item.append(controls, result, votes, actions);
      list.append(item);
    }
    status.textContent = matching.length ? `${matching.length} matching request${matching.length === 1 ? "" : "s"}.` :
      feed.requests.length ? "No requests match this filter." : "No feature requests yet. Be the first to share a use case on GitHub.";
    if (feed.truncated) status.textContent += " Showing the latest fetched requests only; use GitHub to browse the full list.";
    pagination.hidden = pages <= 1;
    previous.disabled = page === 0;
    next.disabled = page === pages - 1;
    pageLabel.textContent = `Page ${page + 1} of ${pages}`;
    updateButtons();
  };
  const loadVotes = async () => {
    if (saving || refreshing || !feed) return;
    refreshing = true;
    refreshVotes.disabled = true;
    updateButtons();
    voteStatus.textContent = "Loading blog votes...";
    try {
      let headers: Record<string, string> = {};
      let storageBlocked = false;
      try { headers = voteHeaders(); }
      catch (error) { storageBlocked = true; console.warn("Could not read the saved voting identifier.", error); }
      const numbers = feed.requests.map(request => request.number);
      if (numbers.length) {
        const response = await fetch(sitePath(`/api/feature-votes?issues=${numbers.join(",")}`), {
          headers, credentials: "omit", signal: AbortSignal.timeout(5_000),
        });
        if (!response.ok) throw new Error(`Vote totals returned HTTP ${response.status}.`);
        const data = await response.json();
        if (!Array.isArray(data.votes) || data.votes.length !== numbers.length ||
          !data.votes.every(validTotals) || new Set(data.votes.map((vote: VoteTotals) => vote.number)).size !== numbers.length ||
          data.votes.some((vote: VoteTotals) => !numbers.includes(vote.number))) throw new Error("Invalid vote totals.");
        totals.clear();
        for (const row of data.votes) totals.set(row.number, row);
      }
      votesReady = !storageBlocked;
      uncertain = false;
      voteStatus.textContent = storageBlocked ? "Your browser prevented reading your voting identifier. Vote counts are visible, but voting requires browser storage." :
        "Blog votes · No sign-in needed. Click your selected vote again to remove it.";
      const supported = sort.querySelector<HTMLOptionElement>('option[value="supported"]')!;
      supported.disabled = false;
      render();
    } catch (error) {
      console.warn("Could not load blog votes.", error);
      votesReady = false;
      voteStatus.textContent = "Blog votes are unavailable. Refresh votes to retry; requests and discussion links still work.";
      sort.querySelector<HTMLOptionElement>('option[value="supported"]')!.disabled = true;
      sort.value = "newest";
      render();
    } finally {
      refreshing = false;
      refreshVotes.disabled = false;
      updateButtons();
    }
  };
  const saveVote = async (number: number, direction: number) => {
    if (saving || refreshing || !votesReady || uncertain) return;
    const result = root.querySelector<HTMLElement>(`[data-vote-result="${number}"]`)!;
    let headers: Record<string, string>;
    try { headers = voteHeaders(true); }
    catch (error) {
      console.warn("Could not save the voting identifier.", error);
      result.textContent = "Voting requires browser storage. Allow storage for this site and try again.";
      return;
    }
    const voter = headers["X-Blog-Voter"];
    const vote = totals.get(number)?.vote === direction ? 0 : direction;
    saving = true;
    result.textContent = "Saving your vote...";
    updateButtons();
    try {
      const response = await fetch(sitePath(`/api/feature-votes/${number}`), {
        method: "POST", headers: { ...headers, "Content-Type": "application/json" },
        credentials: "omit", signal: AbortSignal.timeout(5_000), body: JSON.stringify({ vote }),
      });
      if (!response.ok) {
        if ([400, 403, 404, 409, 415, 429].includes(response.status)) {
          result.textContent = response.status === 429 ? "Too many voting requests. Wait a minute and try again." :
            response.status === 409 ? "Voting is closed for this request." : "This vote wasn't accepted. Refresh the page and try again.";
          return;
        }
        throw new Error(`Voting returned HTTP ${response.status}.`);
      }
      const data = await response.json();
      if (!validTotals(data) || data.number !== number || data.vote !== vote) throw new Error("Invalid saved vote response.");
      if (readVoter() !== voter) throw new Error("Voting identifier changed while saving.");
      totals.set(number, data);
      result.textContent = vote === 0 ? "Your vote was removed." : vote === 1 ? "Your upvote was saved." : "Your downvote was saved.";
      try { window.localStorage.setItem(voteUpdateKey, JSON.stringify({ number, nonce: crypto.randomUUID() })); }
      catch (error) { console.warn("Could not notify other tabs of the saved vote.", error); }
    } catch (error) {
      console.warn("Could not confirm the vote.", error);
      uncertain = true;
      result.textContent = "Couldn't confirm whether your vote was saved. Refresh votes before trying again.";
    } finally {
      saving = false;
      updateButtons();
      if (needsRefresh) {
        needsRefresh = false;
        void loadVotes();
      }
    }
  };
  const load = async () => {
    if (loading) return;
    loading = true;
    retry.hidden = true;
    filters.hidden = true;
    status.textContent = "Loading feature requests from GitHub...";
    try {
      if (localStore) feed = await localStore.read();
      else {
        const response = await fetch(sitePath("/api/feature-requests"), { signal: AbortSignal.timeout(5_000), credentials: "omit" });
        if (!response.ok) throw new Error(`Feature feed returned HTTP ${response.status}.`);
        const data = await response.json();
        if (!Array.isArray(data.requests) || typeof data.truncated !== "boolean" ||
          !data.requests.every((request: FeatureRequest) => Number.isSafeInteger(request.number) && request.number > 0 &&
            request.url === `https://github.com/microsoft/azure-app-service-builder/issues/${request.number}` &&
            typeof request.title === "string" && typeof request.summary === "string" && typeof request.status === "string" &&
            ["open", "closed"].includes(request.state) && Number.isFinite(Date.parse(request.createdAt)) &&
            [request.upvotes, request.downvotes, request.comments].every(count => Number.isSafeInteger(count) && count >= 0))) {
          throw new Error("Feature feed returned invalid requests.");
        }
        feed = data;
      }
      page = 0;
      filters.hidden = false;
      render();
      await loadVotes();
    } catch (error) {
      console.warn("Could not load GitHub feature requests.", error);
      list.replaceChildren();
      pagination.hidden = true;
      status.textContent = "Feature requests are unavailable right now. Retry or browse them on GitHub below.";
      retry.hidden = false;
    } finally { loading = false; }
  };
  filters.addEventListener("submit", event => event.preventDefault());
  filters.addEventListener("change", () => { page = 0; render(); });
  previous.addEventListener("click", () => { page--; render(); });
  next.addEventListener("click", () => { page++; render(); });
  retry.addEventListener("click", load);
  refreshVotes.addEventListener("click", loadVotes);
  window.addEventListener("storage", event => {
    if (event.key === voterKey || event.key === voteUpdateKey || event.key === null) {
      if (saving) needsRefresh = true;
      else void loadVotes();
    }
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) void loadVotes();
  });
  void load();
}
