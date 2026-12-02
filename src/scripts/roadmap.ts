import { matchesPost } from "../lib/search";

const root = document.querySelector<HTMLElement>("[data-roadmap]");
if (root) {
  const form = root.querySelector<HTMLFormElement>("[data-roadmap-form]");
  const input = form?.querySelector<HTMLInputElement>('input[name="q"]');
  const select = form?.querySelector<HTMLSelectElement>('select[name="availability"]');
  const results = root.querySelector<HTMLElement>("[data-roadmap-results]");
  if (!form || !input || !results) throw new Error("Missing roadmap filter controls.");
  const columns = Array.from(root.querySelectorAll<HTMLElement>("[data-roadmap-column]"));
  const historyPage = root.hasAttribute("data-history");
  const pagination = root.querySelector<HTMLElement>("[data-roadmap-pagination]");
  let page = 1;
  let summary = "";
  const pageUrl = (target: number) => {
    const url = new URL(location.href);
    if (target > 1) url.searchParams.set("page", String(target)); else url.searchParams.delete("page");
    return url;
  };
  const pageLink = (target: number, label: string, current: boolean, rel?: string) => {
    const link = document.createElement("a");
    link.href = pageUrl(target).href;
    link.textContent = label;
    link.dataset.page = String(target);
    if (rel) link.rel = rel;
    if (current) link.setAttribute("aria-current", "page");
    return link;
  };
  const renderPagination = (pages: number) => {
    if (!pagination) return;
    pagination.hidden = pages <= 1;
    if (pages <= 1) return pagination.replaceChildren();
    const links: HTMLElement[] = [];
    if (page > 1) links.push(pageLink(page - 1, "Previous", false, "prev"));
    for (let target = 1; target <= pages; target++) links.push(pageLink(target, String(target), target === page));
    if (page < pages) links.push(pageLink(page + 1, "Next", false, "next"));
    pagination.replaceChildren(...links);
  };
  const render = () => {
    let total = 0;
    let shown = 0;
    summary = "";
    for (const column of columns) {
      const cards = Array.from(column.querySelectorAll<HTMLElement>("[data-roadmap-card]"));
      let matching = 0;
      let displayed = 0;
      const limit = Number(column.dataset.limit) || 0;
      const pageSize = Number(column.dataset.pageSize) || 0;
      const matched = cards.map((card) => (!select?.value || card.dataset.availability === select.value)
        && matchesPost({ title: card.dataset.title ?? "", summary: card.dataset.summary ?? "", tags: [] }, input.value, ""));
      const totalMatching = matched.filter(Boolean).length;
      const pages = pageSize ? Math.max(1, Math.ceil(totalMatching / pageSize)) : 1;
      page = Math.min(Math.max(1, page), pages);
      const first = pageSize ? (page - 1) * pageSize : 0;
      cards.forEach((card, index) => {
        const matches = matched[index];
        const position = matching;
        if (matches) matching++;
        const visible = matches && (pageSize ? position >= first && position < first + pageSize : historyPage || !limit || displayed < limit);
        card.hidden = !visible;
        if (visible) displayed++;
      });
      for (const group of Array.from(column.querySelectorAll<HTMLElement>("[data-completed-group]"))) {
        group.hidden = !Array.from(group.querySelectorAll<HTMLElement>("[data-roadmap-card]")).some((card) => !card.hidden);
      }
      if (pageSize) {
        renderPagination(pages);
        if (matching) {
          const range = `Showing ${first + 1}\u2013${first + displayed} of ${matching}`;
          summary = matching === cards.length ? `${range} completed items.` : `${range} matching items (${cards.length} completed).`;
        }
      }
      const count = column.querySelector<HTMLElement>("[data-column-count]");
      const empty = column.querySelector<HTMLElement>("[data-column-empty]");
      if (count) count.textContent = String(matching);
      if (empty) {
        empty.hidden = matching > 0;
        if (historyPage) empty.textContent = cards.length === 0
          ? "No completed items yet. We will add work here once completion is confirmed."
          : "No completed items match your filters. Clear filters or try another search.";
      }
      total += matching;
      shown += displayed;
    }
    results.hidden = false;
    results.textContent = summary || `${total} matching ${total === 1 ? "item" : "items"}${shown < total ? `; showing ${shown}, with older completions in the full history` : ""}.`;
  };
  const fromUrl = () => {
    const params = new URLSearchParams(location.search);
    input.value = (params.get("q") ?? "").slice(0, 200);
    page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
    if (select) {
      const availability = params.get("availability") ?? "";
      select.value = Array.from(select.options).some((option) => option.value === availability) ? availability : "";
    }
    render();
  };
  const update = () => {
    const url = new URL(location.href);
    if (input.value.trim()) url.searchParams.set("q", input.value.trim()); else url.searchParams.delete("q");
    if (select?.value) url.searchParams.set("availability", select.value); else url.searchParams.delete("availability");
    url.searchParams.delete("page");
    page = 1;
    window.history.replaceState(null, "", url);
    render();
  };
  form.hidden = false;
  input.addEventListener("input", update);
  select?.addEventListener("change", update);
  form.addEventListener("submit", (event) => { event.preventDefault(); update(); });
  form.addEventListener("reset", (event) => {
    event.preventDefault();
    input.value = "";
    if (select) select.value = "";
    update();
    input.focus();
  });
  pagination?.addEventListener("click", (event) => {
    if (!(event instanceof MouseEvent) || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[data-page]") : null;
    if (!link) return;
    event.preventDefault();
    page = Number(link.dataset.page) || 1;
    window.history.pushState(null, "", pageUrl(page));
    render();
    root.querySelector<HTMLElement>("[data-roadmap-card]:not([hidden]) a")?.focus({ preventScroll: true });
    results.scrollIntoView?.({ block: "start" });
  });
  window.addEventListener("popstate", fromUrl);
  fromUrl();
}
