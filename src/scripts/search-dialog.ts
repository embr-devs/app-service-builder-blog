import { matchesPost, type SearchablePost } from "../lib/search";
import { sitePath, siteRelativePath } from "../lib/urls";

interface SearchEntry extends SearchablePost { url: string; kind: "Article" | "Roadmap" }
const isEntry = (entry: unknown): entry is SearchEntry => {
  if (!entry || typeof entry !== "object") return false;
  const value = entry as Record<string, unknown>;
  const path = typeof value.url === "string" ? siteRelativePath(value.url) : undefined;
  return typeof value.title === "string" && typeof value.summary === "string"
    && Array.isArray(value.tags) && value.tags.every((tag) => typeof tag === "string")
    && path !== undefined && (
      (value.kind === "Article" && /^\/posts\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(path))
      || (value.kind === "Roadmap" && /^\/roadmap\.html\?item=([a-z0-9]+(?:-[a-z0-9]+)*)#feature-\1$/.test(path))
    );
};
const root = document.querySelector<HTMLElement>("[data-header-search]");
if (root) {
  const panel = root.querySelector<HTMLElement>("[data-site-search]");
  const input = root.querySelector<HTMLInputElement>("input");
  const form = root.querySelector<HTMLFormElement>("form");
  const results = root.querySelector<HTMLUListElement>("[data-search-results]");
  const status = root.querySelector<HTMLElement>("[data-search-status]");
  const retry = root.querySelector<HTMLButtonElement>("[data-search-retry]");
  if (!panel || !input || !results || !status || !retry || !form) throw new Error("Missing site search controls.");
  let entries: SearchEntry[] | undefined;
  let loading: Promise<void> | undefined;
  let activeIndex = -1;
  const select = (index: number) => {
    const links = Array.from(results.querySelectorAll<HTMLAnchorElement>("a"));
    activeIndex = index;
    for (const [i, link] of links.entries()) link.setAttribute("aria-selected", String(i === index));
    const active = links[index];
    if (active) {
      input.setAttribute("aria-activedescendant", active.id);
      active.scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  };
  const render = () => {
    results.replaceChildren();
    activeIndex = -1;
    input.removeAttribute("aria-activedescendant");
    if (!entries) return;
    if (!input.value.trim()) { status.textContent = "Start typing to find articles and roadmap items."; return; }
    const matches = entries.filter((entry) => matchesPost(entry, input.value, ""));
    status.textContent = matches.length ? `${matches.length} results${matches.length > 20 ? "; showing the first 20" : ""}.` : "No results. Try another phrase.";
    for (const entry of matches.slice(0, 20)) {
      const li = document.createElement("li");
      const link = document.createElement("a");
      link.href = entry.url;
      li.setAttribute("role", "presentation");
      link.setAttribute("role", "option");
      link.setAttribute("aria-selected", "false");
      link.id = `search-result-${results.children.length}`;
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
        const response = await fetch(sitePath("/search-index.json"), { signal: AbortSignal.timeout(6_000), credentials: "omit" });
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
    panel.hidden = false;
    input.setAttribute("aria-expanded", "true");
    void load();
  };
  const dismiss = () => {
    panel.hidden = true;
    input.setAttribute("aria-expanded", "false");
    select(-1);
  };
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-controls", results.id);
  input.setAttribute("aria-expanded", "false");
  const key = root.querySelector<HTMLElement>("[data-search-key]");
  if (key) { key.textContent = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "\u2318 K" : "Ctrl K"; key.hidden = false; }
  input.addEventListener("focus", open);
  input.addEventListener("click", open);
  input.addEventListener("input", () => { render(); open(); });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const selected = results.querySelector<HTMLAnchorElement>('a[aria-selected="true"]');
    if (selected && !panel.hidden) selected.click();
    else if (!panel.hidden && results.querySelector("a")) results.querySelector<HTMLAnchorElement>("a")?.click();
    else open();
  });
  retry.addEventListener("click", () => { void load(); });
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !event.altKey && !event.isComposing) {
      event.preventDefault(); input.focus(); open();
    }
  });
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      input.focus();
      dismiss();
      return;
    }
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    const links = Array.from(results.querySelectorAll<HTMLAnchorElement>("a"));
    if (!links.length) return;
    const next = activeIndex < 0 ? (event.key === "ArrowDown" ? 0 : links.length - 1)
      : (activeIndex + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
    event.preventDefault();
    input.focus();
    panel.hidden = false;
    input.setAttribute("aria-expanded", "true");
    select(next);
  });
  document.addEventListener("pointerdown", (event) => {
    if (event.target instanceof Node && !root.contains(event.target)) dismiss();
  });
  root.addEventListener("focusout", (event) => {
    if (!(event.relatedTarget instanceof Node) || !root.contains(event.relatedTarget)) dismiss();
  });
}
