import { matchesPost } from "../lib/search";

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((tag) => typeof tag === "string");

const archive = document.querySelector<HTMLElement>("[data-archive]");
if (archive) {
  const form = archive.querySelector<HTMLFormElement>("form");
  const input = archive.querySelector<HTMLInputElement>("#post-search");
  const topicInput = archive.querySelector<HTMLInputElement>('input[name="topic"]');
  const count = archive.querySelector<HTMLElement>("[data-result-count]");
  const empty = archive.querySelector<HTMLElement>("[data-search-empty]");
  const message = archive.querySelector<HTMLElement>("[data-empty-message]");
  const buttons = Array.from(archive.querySelectorAll<HTMLButtonElement>("[data-filter]"));
  const cards = Array.from(archive.querySelectorAll<HTMLElement>("[data-post-card]")).map((element) => {
    const tags: unknown = JSON.parse(element.dataset.tags ?? "[]");
    if (!isStringArray(tags)) {
      throw new Error("The archive contains an invalid topic list.");
    }
    return {
      element,
      post: { title: element.dataset.title ?? "", summary: element.dataset.summary ?? "", tags },
    };
  });

  if (!form || !input || !topicInput || !count || !empty || !message) {
    throw new Error("The article archive is missing a required search control.");
  }
  let activeTopic = "";
  let inputTimer: number | undefined;

  const render = () => {
    let visible = 0;
    for (const card of cards) {
      const matches = matchesPost(card.post, input.value, activeTopic);
      card.element.hidden = !matches;
      if (matches) visible++;
    }
    count.textContent = `${visible} ${visible === 1 ? "article" : "articles"}`;
    empty.hidden = visible !== 0 || cards.length === 0;
    message.textContent = input.value.trim()
      ? `Nothing matched "${input.value.trim()}". Try another phrase or a different topic.`
      : "Try another topic, or clear the filters to see every article.";
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === activeTopic));
    }
    topicInput.value = activeTopic;
  };

  const updateUrl = (push: boolean) => {
    const url = new URL(window.location.href);
    const query = input.value.trim();
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    if (activeTopic) url.searchParams.set("topic", activeTopic);
    else url.searchParams.delete("topic");
    if (url.href !== window.location.href) {
      if (push) history.pushState(null, "", url);
      else history.replaceState(null, "", url);
    }
    render();
  };

  const fromUrl = () => {
    window.clearTimeout(inputTimer);
    const params = new URLSearchParams(window.location.search);
    input.value = (params.get("q") ?? "").slice(0, 200);
    const topic = params.get("topic") ?? "";
    activeTopic = buttons.some((button) => button.dataset.filter === topic) ? topic : "";
    render();
  };

  input.addEventListener("input", () => {
    render();
    window.clearTimeout(inputTimer);
    inputTimer = window.setTimeout(() => updateUrl(false), 200);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    window.clearTimeout(inputTimer);
    updateUrl(true);
  });
  for (const button of buttons) {
    button.addEventListener("click", () => {
      window.clearTimeout(inputTimer);
      activeTopic = button.dataset.filter ?? "";
      updateUrl(true);
    });
  }
  archive.querySelector<HTMLButtonElement>("[data-clear-search]")?.addEventListener("click", () => {
    window.clearTimeout(inputTimer);
    input.value = "";
    activeTopic = "";
    updateUrl(true);
    input.focus();
  });
  window.addEventListener("popstate", fromUrl);
  fromUrl();
}
