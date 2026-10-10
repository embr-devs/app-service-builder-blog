import { mountComments } from "./comments";

const dialog = document.querySelector<HTMLDialogElement>("[data-roadmap-panel]");
const board = document.querySelector<HTMLElement>("[data-roadmap]");
if (dialog && board && typeof dialog.showModal === "function") {
  const content = dialog.querySelector<HTMLElement>("[data-panel-content]");
  const close = dialog.querySelector<HTMLButtonElement>("[data-panel-close]");
  const permalink = dialog.querySelector<HTMLAnchorElement>("[data-panel-permalink]");
  if (!content || !close || !permalink) throw new Error("Missing roadmap panel controls.");
  const templates = new Map(Array.from(document.querySelectorAll<HTMLTemplateElement>("[data-roadmap-template]"))
    .map((template) => [template.dataset.roadmapTemplate, template]));
  let disposeComments: (() => void) | undefined;
  let selected: string | undefined;
  let restoreFocus: HTMLElement | null = null;
  let navigating = false;
  const clean = () => {
    disposeComments?.();
    disposeComments = undefined;
    content.replaceChildren();
    selected = undefined;
    document.documentElement.classList.remove("roadmap-panel-open");
  };
  const open = (id: string, comments = false) => {
    const template = templates.get(id);
    if (!template) return false;
    if (selected !== id) {
      clean();
      content.append(template.content.cloneNode(true));
      selected = id;
      permalink.href = `/roadmap/${id}.html`;
      const section = content.querySelector<HTMLElement>(".article-comments");
      if (section) disposeComments = mountComments(section);
    }
    document.documentElement.classList.add("roadmap-panel-open");
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    close.focus();
    if (comments) content.querySelector<HTMLElement>(".article-comments")?.scrollIntoView({ block: "start" });
    return true;
  };
  const fromUrl = () => {
    const id = new URL(location.href).searchParams.get("item");
    if (id && templates.has(id)) {
      if (!dialog.open) restoreFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      open(id);
    } else if (dialog.open) {
      navigating = true;
      dialog.close();
    }
  };
  document.addEventListener("click", (event) => {
    if (!(event instanceof MouseEvent) || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("[data-roadmap-card] a, [data-search-results] a") : null;
    if (!link || link.target || link.hasAttribute("download")) return;
    const url = new URL(link.href);
    const match = /^\/roadmap\/([a-z0-9-]+)\.html$/.exec(url.pathname);
    const id = match?.[1];
    if (!id || url.origin !== location.origin || !templates.has(id)) return;
    event.preventDefault();
    restoreFocus = link.closest("[data-search-results]") ? document.querySelector<HTMLInputElement>("#site-search-input") : link;
    if (!open(id, url.hash === "#comments-heading")) return;
    const stateUrl = new URL(location.href);
    const alreadySelected = stateUrl.searchParams.has("item");
    stateUrl.searchParams.set("item", id);
    if (alreadySelected) history.replaceState(history.state, "", stateUrl);
    else history.pushState({ ...history.state, roadmapPanel: true }, "", stateUrl);
  });
  close.addEventListener("click", () => dialog.close());
  const outsidePanel = (event: MouseEvent) => {
    const bounds = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < bounds.left || event.clientX >= bounds.right
      || event.clientY < bounds.top || event.clientY >= bounds.bottom);
  };
  let backdropPress = false;
  dialog.addEventListener("pointerdown", (event) => {
    backdropPress = event.button === 0 && outsidePanel(event);
  });
  dialog.addEventListener("pointercancel", () => { backdropPress = false; });
  dialog.addEventListener("click", (event) => {
    const dismiss = backdropPress && outsidePanel(event);
    backdropPress = false;
    if (dismiss) dialog.close();
  });
  dialog.addEventListener("close", () => {
    clean();
    if (!navigating) {
      if (history.state?.roadmapPanel) history.back();
      else {
        const url = new URL(location.href);
        url.searchParams.delete("item");
        history.replaceState(history.state, "", url);
      }
    }
    navigating = false;
    if (restoreFocus?.isConnected) restoreFocus.focus({ preventScroll: true });
  });
  window.addEventListener("popstate", fromUrl);
  fromUrl();
}
