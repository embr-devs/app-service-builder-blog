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
  const render = () => {
    let total = 0;
    let shown = 0;
    for (const column of columns) {
      const cards = Array.from(column.querySelectorAll<HTMLElement>("[data-roadmap-card]"));
      let matching = 0;
      let displayed = 0;
      const limit = Number(column.dataset.limit) || 0;
      for (const card of cards) {
        const matches = (!select?.value || card.dataset.availability === select.value)
          && matchesPost({ title: card.dataset.title ?? "", summary: card.dataset.summary ?? "", tags: [] }, input.value, "");
        if (matches) matching++;
        const visible = matches && (historyPage || !limit || displayed < limit);
        card.hidden = !visible;
        if (visible) displayed++;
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
    results.textContent = `${total} matching ${total === 1 ? "item" : "items"}${shown < total ? `; showing ${shown}, with older completions in the full history` : ""}.`;
  };
  const fromUrl = () => {
    const params = new URLSearchParams(location.search);
    input.value = (params.get("q") ?? "").slice(0, 200);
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
  window.addEventListener("popstate", fromUrl);
  fromUrl();
}
