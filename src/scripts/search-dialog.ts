import { matchesPost, type SearchablePost } from "../lib/search";

interface SearchEntry extends SearchablePost { url: string; kind: "Article" | "Roadmap" }
const isEntry = (entry: unknown): entry is SearchEntry => {
  if (!entry || typeof entry !== "object") return false;
  const value = entry as Record<string, unknown>;
  return typeof value.title === "string" && typeof value.summary === "string"
    && Array.isArray(value.tags) && value.tags.every((tag) => typeof tag === "string")
    && typeof value.url === "string" && /^\/(?:posts|roadmap)\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(value.url)
    && (value.kind === "Article" || value.kind === "Roadmap");
};
const trigger = document.querySelector<HTMLAnchorElement>("[data-search-trigger]");
const dialog = document.querySelector<HTMLDialogElement>("[data-site-search]");
if (trigger && dialog && typeof dialog.showModal === "function") {
  const input = dialog.querySelector<HTMLInputElement>("input");
  const results = dialog.querySelector<HTMLUListElement>("[data-search-results]");
  const status = dialog.querySelector<HTMLElement>("[data-search-status]");
  const retry = dialog.querySelector<HTMLButtonElement>("[data-search-retry]");
  const close = dialog.querySelector<HTMLButtonElement>("[data-search-close]");
  if (!input || !results || !status || !retry || !close) throw new Error("Missing site search controls.");
  let entries: SearchEntry[] | undefined;
  let loading: Promise<void> | undefined;
  let restoreFocus: HTMLElement | null = null;
  const render = () => {
    results.replaceChildren();
    if (!entries) return;
    if (!input.value.trim()) { status.textContent = "Start typing to find articles and roadmap items."; return; }
    const matches = entries.filter((entry) => matchesPost(entry, input.value, ""));
    status.textContent = matches.length ? `${matches.length} results${matches.length > 20 ? "; showing the first 20" : ""}.` : "No results. Try another phrase.";
    for (const entry of matches.slice(0, 20)) {
      const li = document.createElement("li");
      const link = document.createElement("a");
      link.href = entry.url;
      const label = document.createElement("span");
      label.className = "search-result-kind";
      label.textContent = entry.kind;
      const title = document.createElement("strong");
      title.textContent = entry.title;
      const summary = document.createElement("span");
      summary.className = "search-result-summary";
      summary.textContent = entry.summary;
      link.append(label, title, summary);
      li.append(link);
      results.append(li);
    }
  };
  const load = () => {
    if (entries) { render(); return Promise.resolve(); }
    if (loading) return loading;
    retry.hidden = true;
    status.textContent = "Loading search index...";
    loading = (async () => {
      try {
        const response = await fetch("/search-index.json", { signal: AbortSignal.timeout(6_000), credentials: "omit" });
        if (!response.ok) throw new Error(`Search index returned HTTP ${response.status}.`);
        if (!response.body) throw new Error("Search index response is empty.");
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let text = "";
        let bytes = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > 1_000_000) throw new Error("Search index is too large.");
            text += decoder.decode(value, { stream: true });
          }
          text += decoder.decode();
        } finally { await reader.cancel(); }
        const data: unknown = JSON.parse(text);
        if (!Array.isArray(data) || data.length > 2_000 || !data.every(isEntry)) throw new Error("Invalid search index.");
        entries = data;
        render();
      } catch (error) {
        console.warn("Search index is unavailable.", error);
        status.textContent = "Search is unavailable. Retry, or browse Articles and Roadmap from the menu.";
        retry.hidden = false;
      } finally { loading = undefined; }
    })();
    return loading;
  };
  const open = () => {
    if (dialog.open) return;
    restoreFocus = document.activeElement instanceof HTMLElement ? document.activeElement : trigger;
    dialog.showModal();
    input.focus();
    void load();
  };
  trigger.setAttribute("aria-haspopup", "dialog");
  const key = trigger.querySelector<HTMLElement>("[data-search-key]");
  if (key) { key.textContent = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "\u2318 K" : "Ctrl K"; key.hidden = false; }
  trigger.addEventListener("click", (event) => { event.preventDefault(); open(); });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => restoreFocus?.focus());
  input.addEventListener("input", render);
  retry.addEventListener("click", () => { void load(); });
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !event.altKey && !event.isComposing) {
      event.preventDefault(); open();
    }
  });
  dialog.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    const links = Array.from(results.querySelectorAll<HTMLAnchorElement>("a"));
    if (!links.length) return;
    const current = links.findIndex((link) => link === document.activeElement);
    const next = current < 0 ? (event.key === "ArrowDown" ? 0 : links.length - 1)
      : (current + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
    event.preventDefault();
    links[next]?.focus();
  });
}
